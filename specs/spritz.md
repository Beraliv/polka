# Spritz reading mode

Spritz (rapid serial visual presentation) shows one word at a time at a fixed pace, so a book can be read without turning pages. This spec covers the optional Spritz feature: its setting, its reader screen, and how it keeps the book's progress. It is an [optional feature](optional-features.md), switched on by `SPRITZ=true` on the server.

## Where it lives

| File | Role |
|---|---|
| [`apps/client/src/features/spritz/`](../apps/client/src/features/spritz/) | The whole feature: pure logic, the player, the settings and the screen |
| [`apps/client/src/features/spritz/spritz-player.ts`](../apps/client/src/features/spritz/spritz-player.ts) | `SpritzPlayer`: the word index, play, pause, sentence jumps and speed |
| [`apps/client/src/features/spritz/word-timing.ts`](../apps/client/src/features/spritz/word-timing.ts) | Delay per word, the pivot letter, the speed presets |
| [`apps/client/src/features/spritz/spritz-text.ts`](../apps/client/src/features/spritz/spritz-text.ts) | The book's word list and sentence starts |
| [`apps/client/src/features/spritz/page-word-map.ts`](../apps/client/src/features/spritz/page-word-map.ts) | Maps a word to the page that shows it, and back |
| [`apps/client/src/features/spritz/words.ts`](../apps/client/src/features/spritz/words.ts) | Which tokens count as words |
| [`apps/client/src/features/spritz/create-spritz-player.ts`](../apps/client/src/features/spritz/create-spritz-player.ts) | Solid adapter: visibility, wake lock, cleanup |
| [`apps/client/src/features/spritz/SpritzReaderAction.tsx`](../apps/client/src/features/spritz/SpritzReaderAction.tsx) | The header icon that opens a session |
| [`apps/client/src/features/spritz/SpritzSession.tsx`](../apps/client/src/features/spritz/SpritzSession.tsx) | One open session: keys, page sync and the page claim; exists only while open |
| [`apps/client/src/features/spritz/SpritzOverlay.tsx`](../apps/client/src/features/spritz/SpritzOverlay.tsx) | The overlay's layout (presentation only) |
| [`apps/client/src/features/spritz/ReadingSettings.tsx`](../apps/client/src/features/spritz/ReadingSettings.tsx) | The Reading settings page with the Spritz switch |
| [`apps/client/src/lib/book/tokenize.ts`](../apps/client/src/lib/book/tokenize.ts) | The tokenizer, shared with pagination |

The class and adapter split follows [JavaScript / TypeScript](javascript-typescript.md).

## Behaviour

- **Setting:** Settings → Reading → Spritz → "Spritz reading mode", a switch, off by default. It is kept per device and is not synced.
- **Icon:** with the setting on, the reader header shows a Spritz button next to the contents button. It is disabled until the book has loaded and when the book has no words.
- **Start:** the icon opens the overlay **paused** on the first word of the current page. If a sentence starts within about 25 words before that word, the start moves back to it, and the reader turns back to that sentence's page if it is on the previous one.
- **Screen:** a full-screen overlay. One word is shown, with its pivot letter in the accent colour on a fixed centre line. Below it: a progress bar, "page x / y", and the controls.
- **Controls:** previous sentence, play/pause, next sentence, a speed stepper, and close. Tapping the word also toggles play.
- **Speed:** 150, 200, 250, 300, 350, 400 or 450 words per minute. The default is 300. A stored value outside these falls back to 300. A change applies from the next word.
- **Timing:** the base delay is 60000 ÷ wpm. Multipliers: a comma, semicolon or colon 1.3×; a sentence end 2×; a paragraph or heading end 2.5×; a word longer than 8 characters adds 0.1× for each extra character, capped at 1.5×. The speed is the base rate, not the average.
- **Pause:** stops the timer and keeps the last word on screen.
- **Sentence jumps:** next goes to the start of the next sentence. Previous restarts the current sentence if more than 2 words into it, otherwise goes to the start of the previous sentence. Both keep the play or pause state.
- **End of book:** playback stops on the last word. Play does nothing from there.
- **Close:** the close button or Escape returns to the reader on the page that holds the last word shown.
- **Progress:** Spritz moves the reader's page. The reader's own progress effect then saves it, locally at once and to the server throttled to 10 seconds. A page turns when the word enters it.
- **Auto-pause:** playback pauses when the tab or page is hidden, which covers locking an iPhone. While playing, a Screen Wake Lock is requested where the browser supports it.
- **Keys:** Space toggles play; Left and Right move by sentence; Up and Down change speed; Escape closes. Page-turn keys, swipes and margin taps do nothing while the overlay is open.

## Design

### One word source

The word list and the per-page word counts come from the same tokenizer (`lib/book/tokenize.ts`), which is also what pagination uses. A Spritz word is a token that is not a footnote reference and contains a letter or digit. This drops lone dialogue dashes. Section titles count as words, because they are shown as headings.

Because both sides share the tokenizer, the word count of a page always matches the words the reader shows on it.

### Mapping words to pages

Words are counted within each section. `PageWordMap` keeps a cumulative count per section, so a counting error in one section does not carry into the next. Pages with no words (images, empty lines) are never the page that holds a word.

When the overlay is open, the reader's page follows the current word. Resizing the window or changing font size re-paginates the book, but the word index does not change, so the page is re-derived from it. Nothing moves while the reader is not ready.

### Sentences

A word ends a sentence when, after stripping trailing closing quotes and brackets, it ends in `.`, `!`, `?` or `…`. Three cases do not end a sentence:
- a single-letter initial (`J.`, `Л.`) and clusters such as `Л.Н.`;
- a short list of abbreviations (for example `Mr.`, `Dr.`, `г.`, `т.д.`, `т.п.`);
- a period followed by a word that starts with a lowercase letter.

A paragraph or heading always ends a sentence.

### Pivot

The pivot letter (the optimal recognition point) depends on the word's length, ignoring leading and trailing punctuation: a 1-letter word pivots on letter 1, 2–5 letters on letter 2, 6–9 on letter 3, 10–13 on letter 4, and longer words on letter 5. The word is laid out on a `1fr auto 1fr` grid, so the pivot stays on the centre line. Each side of the pivot shows at most 14 characters: a longer side keeps the letters next to the pivot and ends in an ellipsis, so the displayed word never runs past the screen edge. The font size is capped by the phone width (`min(2.6rem, (100vw − 3rem) / (2 × 0.62 × longest side))`), so a long word is drawn smaller, and a short word keeps its full size. The stored word is unchanged; only its display is cut.

### Timing

The player schedules the next word with a self-correcting timer, so the average speed does not drift and no words are skipped after the page is throttled. Timers are injected, so the player is tested with fake timers.

### Persistence

The setting and the speed are two keys in `localStorage`, read with validation and written with `try`/`catch`. They live in the feature's own settings module, not in the shared store, so the feature can be left out without touching it.

## Invariants

- With the flag off, the feature is not fetched and no Spritz UI appears.
- A word never belongs to a page outside its section.
- Closing the overlay always returns to a page that contains the last word shown.
- Spritz never sends the reader's page-turn, swipe or margin-tap actions while the overlay is open.
- Play at the end of the book does nothing.

## Not supported

- Books without spaces between words (Chinese, Japanese, Thai, Burmese). The whitespace tokenizer would show a whole paragraph as one word. The Spritz button is not offered for books where most words are longer than 40 characters.
- Breaking very long sentences at `;` or `:` for pausing.
- Syncing the setting, speed or position with a different device's Spritz position. Progress syncs as the rest of the reader's progress does.

## Testing

- Pure unit tests: word filtering, sentence boundaries (initials, abbreviations, closing quotes, ellipses, paragraph and heading ends), delay and pivot, speed presets, and `SpritzPlayer` with fake timers (play and pause keeping the word, sentence jumps, end of book, speed change while playing, dispose clears timers).
- Agreement test: a fixture section with styled spans, footnote references, dashes, an image, an empty line and a heading, paginated at several widths. The per-page word counts must sum to the section's count, and each non-empty page must map to itself.
- Settings: invalid stored values fall back to the defaults.
- Headless run: enable the switch, open a book, check the overlay opens paused, play, pause, jump a sentence, close on the page of the last word, and check that the saved progress matches. Repeat after resizing the window and in two-page view.
