// Regenerates the README screenshots in docs/screenshots. See
// docs/screenshots.md for setup and usage.
//
// Every /api request is answered in the browser with made-up data, so no
// server, NAS, credentials or Anthropic API key is involved, and nothing
// private can end up in an image.

import { spawn, type ChildProcess } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, type CDPSession, type Page, type Route } from 'playwright';

const repoRoot = join(import.meta.dirname, '..');
const screenshotsDir = join(repoRoot, 'docs', 'screenshots');
// Public-domain books committed with the script; see books/README.md for
// where they come from.
const booksDir = join(import.meta.dirname, 'books');
const fb2BookPath = join(booksDir, 'anna-karenina.fb2');
const epubBookPath = join(booksDir, 'pride-and-prejudice.epub');

const devServerPort = 5199;
const appUrl = `http://localhost:${devServerPort}`;

// iPhone 12–15 viewport at 3x, matching earlier screenshots (1170×2532).
const phoneViewport = { width: 390, height: 844 };
const phoneScale = 3;

const fakeNasConfig = { ip: '192.168.1.20', port: 445, username: 'reader', share: 'books' };

const fakeNasFolders: Record<string, { name: string; isDirectory: boolean; size?: number }[]> = {
  '': [
    { name: 'en', isDirectory: true },
    { name: 'ru', isDirectory: true },
  ],
};

const chatQuestion = 'Translate "Все счастливые семьи похожи друг на друга" into English';
const chatReply =
  'All happy families are alike; each unhappy family is unhappy in its own way. ' +
  "It's the opening line of Anna Karenina by Leo Tolstoy.";

// Explains the sentence selectTextByTouch selects, in the default language.
const explanationReply =
  'Stepan Arkadyich Oblonsky walks into the dining room of the restaurant where he has brought ' +
  'Levin for lunch. He takes off his coat but keeps his hat tilted on his head, and gives orders ' +
  'to the waiters crowding around him.\n\n' +
  "In the best Moscow restaurants of the time, waiters were often Tatars in tailcoats with napkins over their arms. The scene shows how at home Oblonsky feels in this world of comfort and good dinners, while Levin feels out of place in it.";

async function readVersion(app: 'client' | 'server'): Promise<string> {
  const packageJson = JSON.parse(
    await readFile(join(repoRoot, 'apps', app, 'package.json'), 'utf-8'),
  ) as { version: string };
  return packageJson.version;
}

function toServerSentEvents(events: object[]): string {
  return events
    .map(
      (event) => `event: ${(event as { type: string }).type}\ndata: ${JSON.stringify(event)}\n\n`,
    )
    .join('');
}

async function answerApiRequest(route: Route, serverVersion: string) {
  const request = route.request();
  const path = new URL(request.url()).pathname;
  const method = request.method();

  if (path === '/api/version') {
    return route.fulfill({ json: { version: serverVersion } });
  }
  if (path === '/api/features') {
    return route.fulfill({ json: { features: ['spritz'] } });
  }
  if (path === '/api/ai-providers') {
    return route.fulfill({ json: { providers: ['claude', 'gemini'] } });
  }
  if (path === '/api/smb/config' && method === 'GET') {
    return route.fulfill({ json: fakeNasConfig });
  }
  if (path === '/api/smb/files') {
    const { path: folderPath } = (request.postDataJSON() ?? {}) as { path?: string };
    const entries = (fakeNasFolders[folderPath ?? ''] ?? []).map((entry) => ({
      ...entry,
      path: folderPath ? `${folderPath}/${entry.name}` : entry.name,
    }));
    return route.fulfill({ json: entries });
  }
  if (path.startsWith('/api/progress')) {
    return method === 'POST'
      ? route.fulfill({ status: 204 })
      : route.fulfill({ status: 404, json: { error: 'not found' } });
  }
  if (path === '/api/chat') {
    return route.fulfill({
      headers: { 'Content-Type': 'text/event-stream' },
      body: toServerSentEvents([
        { type: 'block_start', block: { type: 'text', text: '' } },
        { type: 'text_delta', text: chatReply },
        { type: 'message_end', stopReason: 'end_turn' },
      ]),
    });
  }
  if (path === '/api/explain') {
    return route.fulfill({
      headers: { 'Content-Type': 'text/event-stream' },
      body: toServerSentEvents([
        { type: 'block_start', block: { type: 'text', text: '' } },
        { type: 'text_delta', text: explanationReply },
        { type: 'message_end', stopReason: 'end_turn' },
      ]),
    });
  }
  return route.fulfill({ status: 404, json: { error: `No fake response for ${method} ${path}` } });
}

async function startDevServer(): Promise<ChildProcess> {
  const devServer = spawn(
    'pnpm',
    ['exec', 'vite', '--port', String(devServerPort), '--strictPort'],
    { cwd: join(repoRoot, 'apps', 'client'), stdio: 'ignore' },
  );
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      await fetch(appUrl);
      return devServer;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  devServer.kill();
  throw new Error(`Dev server did not start on ${appUrl}`);
}

// Fonts, cover images and page layout settle a moment after the DOM does.
// After a scripted click the mouse stays where it clicked, leaving a hover
// highlight (e.g. on a NAS folder), and the clicked button keeps a focus ring.
// A person tapping a phone sees neither, so both are cleared.
async function settle(page: Page) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
}

async function capture({ page, name }: { page: Page; name: string }) {
  await settle(page);
  const clientVersion = await readVersion('client');
  const filePath = join(screenshotsDir, `${name}-${clientVersion}.png`);
  await page.screenshot({ path: filePath });
  console.log(`saved ${filePath}`);
}

async function addBookFromDevice({ page, bookPath }: { page: Page; bookPath: string }) {
  await page.goto(appUrl);
  await page.locator('input[type="file"]').setInputFiles(bookPath);
  await page.waitForURL(/\/reader\//);
  await page.locator('.reader-page-info').waitFor();
}

// Jumps to a fixed chapter so every run shows the same page. Chapter titles can
// repeat when each part restarts its numbering, so the first match wins.
async function jumpToChapter({ page, title }: { page: Page; title: RegExp }) {
  await page.getByRole('button', { name: 'Table of contents' }).click();
  // Matched on the title alone: the entry's full text also ends with its page
  // number.
  await page
    .locator('.toc-entry')
    .filter({ has: page.locator('.toc-entry-title', { hasText: title }) })
    .first()
    .click();
  await page.locator('.toc-overlay').waitFor({ state: 'detached' });
}

// Footnote links render with zero height, so Playwright's visibility checks
// treat them as hidden; their position on screen is used instead.
async function findOnScreenFootnoteIndex(page: Page): Promise<number> {
  return page.locator('.footnote-ref').evaluateAll((links) =>
    links.findIndex((link) => {
      const rect = link.getBoundingClientRect();
      return (
        rect.width > 0 &&
        rect.left >= 0 &&
        rect.right <= window.innerWidth &&
        rect.top >= 0 &&
        rect.top <= window.innerHeight
      );
    }),
  );
}

async function openFootnoteOnCurrentOrLaterPage(page: Page) {
  for (let turnedPages = 0; turnedPages < 50; turnedPages += 1) {
    const footnoteIndex = await findOnScreenFootnoteIndex(page);
    if (footnoteIndex !== -1) {
      // A real click needs a non-empty box to aim at, so the click event is
      // dispatched directly.
      await page.locator('.footnote-ref').nth(footnoteIndex).dispatchEvent('click');
      return;
    }
    await page.keyboard.press('ArrowRight');
  }
  throw new Error('No footnote found within 50 pages');
}

type Point = { x: number; y: number };

// Where the `wordIndex`-th word (counting whitespace-separated runs) of a
// reader paragraph's first text node sits on screen, plus the paragraph's line
// height, so callers can aim a touch at it.
async function findWordOnScreen({
  page,
  paragraphIndex,
  wordIndex,
}: {
  page: Page;
  paragraphIndex: number;
  wordIndex: number;
}): Promise<{ left: number; right: number; centerY: number; lineHeight: number }> {
  return page
    .locator('.reader-paragraph')
    .nth(paragraphIndex)
    .evaluate((paragraphEl, targetWordIndex) => {
      const textNode = document.createTreeWalker(paragraphEl, NodeFilter.SHOW_TEXT).nextNode();
      const word = [...(textNode?.textContent ?? '').matchAll(/\S+/g)][targetWordIndex];
      if (!textNode || !word) {
        throw new Error(`No word ${targetWordIndex} in this paragraph`);
      }
      const range = document.createRange();
      range.setStart(textNode, word.index);
      range.setEnd(textNode, word.index + word[0].length);
      const rect = range.getBoundingClientRect();
      return {
        left: rect.left,
        right: rect.right,
        centerY: rect.top + rect.height / 2,
        lineHeight: parseFloat(getComputedStyle(paragraphEl).lineHeight),
      };
    }, wordIndex);
}

// Playwright has no long-press or touch drag, so raw touches are sent through
// the Chrome DevTools Protocol. Chromium turns them into touch and pointer
// events exactly as it would for a finger, which is what the reader's
// long-press and handle dragging listen to.
async function sendTouch({ cdp, type, point }: { cdp: CDPSession; type: string; point?: Point }) {
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: point ? [{ x: point.x, y: point.y }] : [],
  });
}

async function longPress({ page, cdp, point }: { page: Page; cdp: CDPSession; point: Point }) {
  await sendTouch({ cdp, type: 'touchStart', point });
  // Comfortably past the reader's LONG_PRESS_MS.
  await page.waitForTimeout(700);
  await sendTouch({ cdp, type: 'touchEnd' });
}

async function touchDrag({
  page,
  cdp,
  from,
  to,
}: {
  page: Page;
  cdp: CDPSession;
  from: Point;
  to: Point;
}) {
  await sendTouch({ cdp, type: 'touchStart', point: from });
  const steps = 10;
  for (let step = 1; step <= steps; step += 1) {
    const progress = step / steps;
    await sendTouch({
      cdp,
      type: 'touchMove',
      point: { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress },
    });
    // The reader applies at most one drag position per animation frame.
    await page.waitForTimeout(32);
  }
  await sendTouch({ cdp, type: 'touchEnd' });
}

// Long-presses a word, then drags the end handle a few lines down, so the
// screenshot shows a multi-line selection with its handles and toolbar. In
// Part 1, Chapter X this selects the sentence "Облонский снял пальто … с
// салфетками." from the chapter's opening paragraph.
async function selectTextByTouch({ page, cdp }: { page: Page; cdp: CDPSession }) {
  const startWord = await findWordOnScreen({ page, paragraphIndex: 0, wordIndex: 27 });
  await longPress({
    page,
    cdp,
    point: { x: (startWord.left + startWord.right) / 2, y: startWord.centerY },
  });
  const handleBox = await page.locator('.selection-handle--end').boundingBox();
  if (!handleBox) {
    throw new Error('Long-press did not start a selection');
  }
  const endWord = await findWordOnScreen({ page, paragraphIndex: 0, wordIndex: 47 });
  await touchDrag({
    page,
    cdp,
    from: { x: handleBox.x + handleBox.width / 2, y: handleBox.y + handleBox.height / 2 },
    // Just inside the word's right edge, so the whole word (and its full
    // stop) is selected. The reader reads a dragged handle's position half a
    // line above the finger, since the handle hangs below its line; aim that
    // much lower.
    to: { x: endWord.right - 1, y: endWord.centerY + endWord.lineHeight / 2 },
  });
}

async function main() {
  const serverVersion = await readVersion('server');
  const devServer = await startDevServer();
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport: phoneViewport,
      deviceScaleFactor: phoneScale,
      isMobile: true,
      hasTouch: true,
      colorScheme: 'dark',
    });
    // Matched on the path prefix rather than a `**/api/**` glob, which would
    // also catch the dev server's source modules under src/lib/api/.
    await context.route(
      (url) => url.pathname.startsWith('/api/'),
      (route) => answerApiRequest(route, serverVersion),
    );
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);

    await page.goto(appUrl);
    await page.locator('.empty-state').waitFor();
    await capture({ page, name: 'HomePage' });

    await addBookFromDevice({ page, bookPath: epubBookPath });
    // In this edition the title starts with an illustration caption:
    // "“Protested he must be entirely mistaken.” CHAPTER XXIII."
    await jumpToChapter({ page, title: /\bCHAPTER XXIII\.$/ });
    await capture({ page, name: 'ReaderPage-epub' });

    await addBookFromDevice({ page, bookPath: fb2BookPath });
    // Part 1, Chapter X, which has footnotes translating French phrases.
    await jumpToChapter({ page, title: /^X\.$/ });
    await capture({ page, name: 'ReaderPage-fb2' });

    await selectTextByTouch({ page, cdp });
    await capture({ page, name: 'ReaderPageWithSelection-fb2' });

    await page.getByRole('button', { name: 'Explain' }).click();
    await page.locator('.explanation-text').waitFor();
    await capture({ page, name: 'ReaderPageWithExplanation-fb2' });
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Table of contents' }).click();
    await page.locator('.toc-entry.active').waitFor();
    await capture({ page, name: 'ReaderPageWithContents-fb2' });
    await page.keyboard.press('Escape');

    await openFootnoteOnCurrentOrLaterPage(page);
    await capture({ page, name: 'ReaderPageWithFootnote-fb2' });

    // Spritz is off by default, so switch it on just for this screen.
    await page.evaluate(() => localStorage.setItem('polka:spritz-enabled', 'true'));
    await page.reload();
    await page.locator('.reader-page-info').waitFor();
    await page.getByRole('button', { name: 'Spritz reading mode' }).click();
    await page.locator('.spritz-overlay').waitFor();
    await capture({ page, name: 'ReaderPageWithSpritz-fb2' });
    await page.keyboard.press('Escape');
    await page.locator('.spritz-overlay').waitFor({ state: 'detached' });
    await page.keyboard.press('Escape');

    await page.goto(appUrl);
    await page.locator('.shelf').first().waitFor();
    await capture({ page, name: 'HomePageWithFiles' });

    await page.getByRole('button', { name: 'Add from NAS' }).click();
    await page.getByText('ru', { exact: true }).waitFor();
    await capture({ page, name: 'HomePageWithNasNavigation' });

    for (const settingsPath of ['', 'nas', 'ai', 'reading', 'developer']) {
      await page.goto(`${appUrl}/settings/${settingsPath}`);
      await page.locator('.page-title').waitFor();
      await capture({ page, name: `SettingsPage-${settingsPath || 'root'}` });
    }

    await page.goto(`${appUrl}/chat`);
    await page.locator('.chat-textarea').fill(chatQuestion);
    await page.getByRole('button', { name: 'Send' }).click();
    await page.getByText(chatReply).waitFor();
    await capture({ page, name: 'ChatPage' });
  } finally {
    await browser.close();
    devServer.kill();
  }
}

await main();
