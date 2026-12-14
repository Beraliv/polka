# Optional features

Some features are off unless the server's `.env` switches them on. An optional feature is loaded only when it is switched on, so the app that runs without it does not fetch its code. This spec covers the mechanism; each feature has its own spec (for example [Spritz](spritz.md)).

## Where it lives

| File | Role |
|---|---|
| [`packages/shared/src/index.ts`](../packages/shared/src/index.ts) | `FEATURE_IDS`, `FeatureId`, `isFeatureId`, `FeaturesResponse` |
| [`apps/server/src/lib/features.ts`](../apps/server/src/lib/features.ts) | `listEnabledFeatures`: reads the flags from the environment |
| [`apps/server/src/routes/features.ts`](../apps/server/src/routes/features.ts) | `GET /api/features`: the enabled feature ids |
| [`apps/client/src/lib/api/fetchFeatures.ts`](../apps/client/src/lib/api/fetchFeatures.ts) | Client call to `GET /api/features`; never throws |
| [`apps/client/src/features/registry.ts`](../apps/client/src/features/registry.ts) | `FEATURES` and `isFeatureEnabled`: the one place a feature is registered |
| [`apps/client/src/features/types.ts`](../apps/client/src/features/types.ts) | `FeatureDefinition` and `ReaderFeatureContext` |
| [`apps/client/src/store/books.ts`](../apps/client/src/store/books.ts) | `availableFeatures` and `BookStore.loadFeatures()` |
| [`apps/client/src/main.tsx`](../apps/client/src/main.tsx) | Starts the feature fetch at launch |
| [`apps/client/src/settings/tree.ts`](../apps/client/src/settings/tree.ts) | Adds a settings page for each feature that has one |
| [`apps/client/src/components/ReaderPage.tsx`](../apps/client/src/components/ReaderPage.tsx) | Renders each enabled feature's reader action |

## Behaviour

- **Switching on:** a feature is on when its environment variable is exactly `true` on the server. The variable is the feature id upper-cased, with `-` replaced by `_` (`spritz` → `SPRITZ`). Any other value (`false`, empty, `1`, `TRUE`) leaves it off.
- **Changing it:** restart the server and reload the app. The client needs no rebuild.
- **Unknown list:** until the server answers, every feature is treated as unknown and hidden, the same as the AI providers. If the server is unreachable, the features stay hidden until a reload.
- **Off features cost nothing:** an off feature's code is not requested. Its settings page is not listed and its reader action is not rendered. A direct visit to a feature's settings page shows an empty page until the server's list arrives, then either shows the page or redirects to Settings; its code is fetched only in the first case.

## Design

### One feature, one folder, one entry

A feature is three things:
1. An environment flag on the server, listed in `.env.example`.
2. A folder `apps/client/src/features/<id>/` with its code, styles and any lazy-loaded components.
3. One `FeatureDefinition` in `features/registry.ts`.

The registry holds only static metadata and lazy components (`lazy(() => import(...))`). Solid fetches a component's code the first time it renders, so the feature's chunk is downloaded only when the feature is on.

### The server only lists ids

`GET /api/features` returns `{ features: [...] }` with ids and nothing else. It does not expose flag values or any other configuration.

### The tri-state check

`isFeatureEnabled(id)` returns `true`, `false` or `null` (unknown), like the settings availability predicates. An affordance (a menu entry, a header button) shows only on `true`. A direct URL is refused only on `false`, so a bookmark still opens while the list is unknown.

### The reader context

A reader action receives a `ReaderFeatureContext` and nothing else from the reader:
- read-only accessors for the book's sections, pages, section starts and the current first visible page;
- `goToPage(pageIndex)`, which clamps and respects two-page view, so the reader's existing progress effect saves the position;
- `claimOverlay()`, which returns a release function. While an overlay is claimed, page-turn keys, swipes and margin taps are blocked, and Escape does not leave the reader. The feature handles its own Escape.

## Invariants

- A feature whose flag is not `true` never fetches its code and never shows any UI.
- The server exposes only feature ids.
- Every feature's code is loaded through `lazy()`, so the app's main bundle does not grow with each feature.

## Not supported

- Changing a flag without restarting the server and reloading the app.
- Per-user or per-device flags. The flags belong to the server.
- Features that need a server route of their own beyond `GET /api/features`.

## Testing

- Server: `features.test.ts` covers the empty list, `SPRITZ=true` listed, and `false`, empty, `1` and `TRUE` ignored.
- Client: `isFeatureEnabled` tri-state (unknown, on, off), and `fetchFeatures` returning an empty list on failure.
- A headless run with `/api/features` returning `[]` makes no request for a feature chunk and shows no Reading settings page.
