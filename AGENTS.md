# Code guidelines

Detailed specs live in [`specs/`](specs/) and are part of these guidelines. Read a spec only when the change touches the files it covers:

- [JavaScript / TypeScript](specs/javascript-typescript.md), when changing `*.js`, `*.jsx`, `*.ts` or `*.tsx` files
- [Text selection](specs/text-selection.md), when changing the reader's text selection: `selection-manager.ts`, `create-selection-manager.ts`, `text-offsets.ts`, `copy-text.ts`, `SelectionOverlay.tsx`, `SelectionToolbar.tsx`, or the selection wiring in `ReaderPage.tsx`
- [Explanation](specs/explanation.md), when changing the Explain action: `explain.ts` (server), `explanation-manager.ts`, `create-explanation-manager.ts`, `ExplanationSheet.tsx`, `AiConfigurationSettings.tsx`, `EXPLANATION_LANGUAGES` in `packages/shared`, or the explanation wiring in `ReaderPage.tsx`
- [Chat](specs/chat.md), when changing the Chat page or when the Chat icon and the AI provider setting are offered: `HomePage.tsx`'s Chat icon, `ChatPage.tsx`, `ai-provider.ts`, `openai-reply.ts`, `ai-providers` routes, `settings/tree.ts`, `AiConfigurationSettings.tsx`, or the availability state in `store/books.ts`
- [Navigation](specs/navigation.md), when changing page turning: `page-navigation.ts`, `create-page-navigation.ts`, `PageNavigationButtons.tsx`, or the navigation wiring in `ReaderPage.tsx` (keys, swipes, margin taps, prev/next buttons)
- [Model experiment](specs/model-experiment.md), when changing `scripts/model-experiment/`, `explain-settings.ts`, or the decision records `docs/claude-models.md`, `docs/gemini-models.md` and `docs/openai-models.md`

## Philosophy

- **Descriptive names > brevity** — a name that explains what something is or does is always better than a short one. Avoid abbreviations and single-letter variables outside of trivial loop counters.
- **Correctness > cleverness** — prefer straightforward, readable code over compact or "clever" solutions. If a reader has to pause to understand it, rewrite it.
- **Comments**: comments are added to explain why the logic has been added, why the code works one way and not another, why the code works when it looks like it won't, etc; comments that explain the "what" are redundant and require removal.

## Functions

- **Maximum 2 parameters.** If a function needs more than 2 inputs, group them into a named options object instead.

  ```ts
  // bad
  function buildPages(contentEl, sections, availableHeight, availableWidth) { ... }

  // good
  function buildPages({ contentEl, sections, availableHeight, availableWidth }: BuildPagesOptions) { ... }
  ```

- This rule applies to all function types: plain functions, arrow functions, methods, and callbacks.
- Exception: a well-known positional pair (e.g. `(error, result)` in a Node callback) is acceptable where it matches an established convention, but prefer the options-object style when in doubt.

## UI

- **Icons must be SVG, not ASCII/Unicode symbols or emojis.** When adding icon-like UI elements (close/X button, add/+ button, arrows, chevrons, file/folder markers, decorative illustrations, etc.), use an inline SVG icon instead of text characters like `×`, `+`, `✕`, `→`, or `⚙`, or emojis like `📁`, `📖`, or `📚`. Text glyphs and emojis render inconsistently across platforms and fonts; SVGs are crisp, stylable, and alignable.

## Documentation

- **Every big slice of functionality must be documented in `README.md` under the "Features" section**, in the same commit that introduces it. Small fixes and internal refactors don't need a README entry.
- **Small features must be documented in `docs/features.md`**, in the same commit that introduces them.
- **README's Features section must not repeat `docs/features.md`.** A feature belongs in exactly one place: format-level parser/reader capabilities (anything with an FB2/EPUB dimension) go in the `docs/features.md` matrix only; README keeps app-level features and the link to the matrix.
- **UI screenshots must stay current.** Any change to user-visible UI (copy, icons, layout, new screens) must regenerate the README screenshots by following [docs/screenshots.md](docs/screenshots.md).

## Versioning

- **Bump an app's version only when the branch makes a functional change to that app.** A functional change alters what the built app does or shows. Tests, comments, formatting and docs don't count. A change to only the client leaves the server's version alone, and the other way round, because every new version publishes a Docker image and self-hosters would get an update that does nothing. A change in `packages/shared` counts for each app whose behaviour it changes.
- **Each branch bumps an app's version once**, in the `version` field of its `package.json`, in the first commit that makes a functional change to that app. Later commits on the same branch leave that version alone, however many changes stack up. Example: a branch with several stacked client features goes `0.4.0` → `0.5.0`, not one bump per commit (`0.4.0` → `0.4.1` → `0.5.0` → `0.5.3`).
- **Pick each app's bump by the branch as a whole:** minor if it adds a feature to that app, patch if it only fixes. The two apps don't have to share a number.
- **An app already bumped on the branch is not bumped again**, even for new commits. Only a new branch, or a user request, starts another bump.

## Git

- **When a commit addresses a GitHub issue, link it with `Closes #<issue-number>`** on its own line in the commit message body.
- **Follow the "Before committing" workflow in `CONTRIBUTING.md`** before considering any change done.
