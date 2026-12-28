# Navigation

How the reader turns pages: swipe, tap or click on a page margin, the prev/next arrow buttons, and the keyboard.

## Where it lives

| File (under `apps/client/src`) | Role |
|---|---|
| [`lib/page-navigation.ts`](../apps/client/src/lib/page-navigation.ts) | `PageNavigation`: classifies a press as a swipe, a margin tap or neither, and calls the page turn. Framework-free |
| [`lib/create-page-navigation.ts`](../apps/client/src/lib/create-page-navigation.ts) | Solid adapter over it: converts DOM pointer events and listens for releases on `window` |
| [`components/PageNavigationButtons.tsx`](../apps/client/src/components/PageNavigationButtons.tsx) | The prev/next arrow buttons shown on hover |
| [`components/ReaderPage.tsx`](../apps/client/src/components/ReaderPage.tsx) | Supplies the page turns, the overlay check and the selection dismissal; keeps the keyboard and the long-press timer |

The split between the class and its adapter follows [JavaScript / TypeScript](javascript-typescript.md).

## Behaviour

### Swipe

| Gesture | Result |
|---|---|
| Finger moves left | Next page |
| Finger moves right | Previous page |

This is the convention of Apple Books and Kindle: the page is dragged away in the direction of the finger.

A touch counts as a swipe when it ends with:

- horizontal travel of at least `SWIPE_MIN_DISTANCE_PX` (50), and
- horizontal travel at least `SWIPE_DIRECTION_RATIO` (2) times the vertical travel, so a diagonal or vertical scroll never turns the page.

There is no time limit: a slow drag is still a swipe. A swipe can start anywhere on the reading area, margins included. It turns the page once, on release; the page does not follow the finger.

### Margin tap and click

| Gesture | Result |
|---|---|
| Tap or click in the left margin | Previous page |
| Tap or click in the right margin | Next page |

- A margin is a strip of `MARGIN_ZONE_REM` (2rem, following the font size) at the left and right edge of the reading area. In two-page view the margins are the outer edges of the spread, not the edges of each page.
- A press counts as a tap or click when the pointer moves no further than `TAP_MOVE_TOLERANCE_PX` (10) between press and release. A press that moves further is a swipe or a drag, never a tap.
- Taps and clicks in the text area don't turn the page. They keep their own meaning: footnote markers, images, and dismissing a selection. Any other tap or click in the text switches the reader view (see [Reader views](#reader-views)).
- The release must land inside the reading area. A press that ends over the header or outside the reader turns nothing.
- Touch and mouse follow the same rule. Each click turns the page once, so a double-click in a margin turns it twice.
- The hover arrow buttons stay as a visible affordance for the mouse and sit inside the margin. Their press does not start a margin press, so the page turns exactly once, from the button's click.

### Reader views

The reader has two views over the same text. The text, its font size and its pagination are the same in both; only the bars above and below it change.

| View | Screen | Top | Bottom |
|---|---|---|---|
| Controls | `ReaderPage` | Back button, book title centred, contents button | Page number "N / total", centred |
| Immersive | `ReaderPageWithChapterProgress` | Book title, centred | Pages left in chapter, centred |

- A book opens in the controls view. Whenever the controls show, the view switches back to the immersive view after `IMMERSIVE_DELAY_MS` (3 seconds), so the controls only stay while the reader is using them.
- A tap or click in the text switches between the two views. It follows the same exclusions as a margin tap: footnote markers, images, buttons, and dismissing a selection don't switch the view. A click that is part of a double-click (or a longer multi-click) doesn't either, since a double-click selects a word.
- A tap in the immersive view shows the controls and starts the delay again. A tap in the controls view switches to the immersive view at once.
- The delay runs only while the controls show, the text is on screen, and no overlay or selection is open. Closing an overlay, clearing a selection, or repaginating after a resize starts it again with the full delay, so the controls never disappear under an open overlay.
- A press that starts a selection (a long press or a mouse drag) never switches the view.
- Switching never re-paginates. The header and the bottom band keep their height in both views; the elements that a view hides keep their space and become invisible. The book title is centred in both views, which works because the back and contents buttons are the same width. This keeps the page breaks, and the position in the text, unchanged.
- The view is not saved. Every time a book is opened, it starts in the controls view.
- While an overlay (footnote, image, contents, explanation) or a selection is open, taps don't switch the view.
- On a mouse, the view switches on click; nothing appears on hover except the prev/next arrow buttons, as before.

### Chapter progress

In the immersive view, the bottom of the reading area shows "N pages left in chapter", centred, above the bottom safe area (see [Safe areas](#safe-areas)). The controls view shows the page number there instead, so the two never appear together. The label is always visible in the immersive view, with no hover or tap of its own.

- It counts the pages after the last visible page that belong to the current chapter, so on a two-page spread it counts from the right-hand page.
- The chapter is the deepest table-of-contents entry that starts on or before the visible page, the entry the contents sheet highlights. It ends where the next entry at the same or a shallower level starts, so a subsection doesn't end its chapter early. The last chapter ends at the end of the book.
- A label reads "1 page left in chapter" for one page and "Last page in chapter" on the chapter's last page. The label is absent when the TOC places no chapter before the visible page.
- The label updates with the page.

The count is computed by `pagesLeftInChapter` in [`lib/chapter-progress.ts`](../apps/client/src/lib/chapter-progress.ts), which is framework-free and tested in `lib/chapter-progress.test.ts`. The view switching is in `ReaderPage.tsx`, and the bar layout is in `styles.css`.

### Safe areas

Anything placed at the top or bottom edge of the screen is offset by the system's safe area, so it clears the status bar and the home indicator. The offset is the inset itself, read from `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`, not a fixed margin: a fixed number fails on devices whose inset differs. Extra space beyond the inset (the gap under the text, the label's offset) is a separate margin added on top.

- Measured on an iPhone in Safari with the Web Inspector probe (see [Measuring the insets](../docs/screenshots.md)): top `0px`, bottom `34px`, left `0px`, right `0px`. The bottom value is the home indicator; the top is 0 in the browser tab.
- `index.html` declares `viewport-fit=cover`. Without it WebKit reports both insets as 0, so the offsets do nothing on an iPhone.
- `styles.css` defines `--safe-area-top` and `--safe-area-bottom` once on `:root`. Every edge element uses these variables, not `env()` directly.
- The app shell (`#app`) takes both insets as padding, so every page is clear of them. The reader header adds the top inset to its own padding, because the reader is `position: fixed` and sits outside that padding. The reader content, the page number and the pages-left label use the bottom inset.
- Bottom sheets and modals (explanation, modal, footnote popup, table of contents) add the bottom inset to their own padding, so their background covers the home indicator area.
- Every new element placed at a screen edge uses these variables. Don't hard-code a top or bottom margin to avoid an overlap.

### Keyboard

Unchanged: `ArrowRight`, `PageDown` and `Space` go to the next page; `ArrowLeft` and `PageUp` to the previous one. They stay in `ReaderPage.tsx` and call the same page turns the gestures use.

### Page step and edges

- A turn moves by one page, or by two in two-page view (spreads keep starting on an even index).
- At the first page, previous does nothing; at the last page (or last spread), next does nothing. There is no wrap-around, no bounce animation, and the arrow button is disabled at that edge as today.
- Every turn scrolls the reading area back to the top.

### When navigation is blocked

Gestures and keys do nothing while an overlay sits over the page: an open footnote, a fullscreen image, the TOC, or the explanation sheet.

An open text selection is treated differently by input:

- **Keys** do nothing, so a stray key can't close the selection.
- **A swipe or margin tap** only closes the selection and does not also turn the page. The next gesture turns it.
- **A drag** (mouse selection) never turns the page and leaves the selection alone.

A long-press that starts a selection never turns the page on release, since its release is not a tap. The long-press timer in `ReaderPage.tsx` abandons the press as it fires.

## Design

### Press in progress, decided on release

`PageNavigation` holds no state worth observing, so it has no `subscribe`. It holds only the press in progress (pointer id, pointer type, start point) and exposes:

```ts
class PageNavigation {
  constructor(options: {
    onPreviousPage: () => void;
    onNextPage: () => void;
    isBlocked: () => boolean;        // an overlay covers the page
    dismissSelection: () => boolean; // closes a selection; returns true if one was open
  });

  pressStart(press: { pointerId: number; pointerType: string; x: number; y: number }): void;
  pressEnd(release: { pointerId: number; x: number; y: number; areaRect: ViewportRect; marginWidthPx: number }): void;
  pressCancel(pointerId: number): void;
  abandonPress(): void;
}
```

`pressEnd` decides in this order:

1. Not the pointer that started the press → nothing.
2. An overlay is open, or the release is outside the reading area → nothing.
3. Neither a tap nor a swipe (a mouse drag, or a short or diagonal move) → nothing.
4. A selection is open → it is closed, and nothing else happens.
5. A tap turns by margin side; a swipe turns by direction.

The geometry (`swipeTurn`, `marginTurn`) is exported as pure functions and tested without events.

Each function takes at most two parameters, or one options object (see [JavaScript / TypeScript](javascript-typescript.md)).

### One pointer pipeline

Presses start on the reading area (`onPointerDown`). Releases and cancels are listened to on `window`, so a finger that lifts outside the reading area still ends its press. Otherwise the next tap would look like a second finger.

- The reading area sets `touch-action: pan-y`, so the browser keeps vertical scrolling but leaves horizontal drags to us. Without it the browser claims horizontal pans and fires `pointercancel`, and the swipe is lost.
- A `pointercancel` (the browser started a scroll) ends the press with no turn.
- A second finger on the page cancels the press. A pinch never turns the page, and neither finger's release does.
- `abandonPress()` is for the long-press timer, which takes the gesture for a selection.

### Mouse drag vs. click

A mouse press-and-drag starts a text selection. A mouse never swipes, and a drag is neither a tap nor a swipe for navigation, so dragging to select can never turn the page.

### Arrow buttons

The arrow buttons stop their own `pointerdown` from reaching the reading area. Without that a press on the button would also count as a margin tap, and the page would turn twice.

## Invariants

- **No framework imports in `page-navigation.ts`.** Its tests run without Solid or a DOM.
- **A gesture turns the page at most once.** The arrow buttons stop their own press from reaching the reading area.
- **Direction is defined in one place** (`TURN_FOR_SWIPE_DIRECTION` in `page-navigation.ts`), so changing the convention touches one line.
- **Thresholds are named constants**, exported for tests: `SWIPE_MIN_DISTANCE_PX`, `SWIPE_DIRECTION_RATIO`, `MARGIN_ZONE_REM`, `TAP_MOVE_TOLERANCE_PX`.

## Not supported

- Page-turn animation or a page that follows the finger.
- Swipe with a mouse or trackpad drag.
- Tap zones that can be resized, swapped, or turned off in settings.
- Vertical swipes (they scroll).
- Wrapping from the last page to the first.

## Testing

Unit tests in [`lib/page-navigation.test.ts`](../apps/client/src/lib/page-navigation.test.ts) cover the geometry and `PageNavigation`: swipe direction and thresholds, diagonal rejection, margin hit-testing on each side, tap vs. move tolerance, mouse drags, blocked state, selection dismissal, outside-area releases, cancels, second pointers and abandoned presses.

Real gestures were checked in headless Chromium with Playwright, sending touch through the DevTools protocol as the screenshot script does: swipes both ways, a vertical swipe, margin taps, mouse clicks in the margins, the arrow buttons (one turn each), the arrow keys, a mouse drag, a long-press, and a margin tap while a selection is open. iOS Safari still needs a check on a device, mainly that a vertical scroll is not cancelled by a horizontal swipe.
