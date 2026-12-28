# Explanation

The reader's Explain action: the AI explains a passage the reader selected, in a sheet at the bottom of the page, in the language chosen in Settings.

## Where it lives

| File | Role |
|---|---|
| [`packages/shared/src/index.ts`](../packages/shared/src/index.ts) | `EXPLANATION_LANGUAGES`, `ExplainRequest` |
| [`apps/server/src/routes/explain.ts`](../apps/server/src/routes/explain.ts) | `POST /api/explain`: the route and the call to the AI |
| [`apps/server/src/lib/explain-settings.ts`](../apps/server/src/lib/explain-settings.ts) | The prompt, token cap and model setup for each provider, shared with the [model experiment](model-experiment.md) |
| [`apps/server/src/lib/gemini-reply.ts`](../apps/server/src/lib/gemini-reply.ts) | The Gemini stream, when Settings picks Gemini |
| [`apps/server/src/lib/openai-reply.ts`](../apps/server/src/lib/openai-reply.ts) | The OpenAI stream, when Settings picks OpenAI |
| [`apps/client/src/lib/explanation-manager.ts`](../apps/client/src/lib/explanation-manager.ts) | `ExplanationManager`: requesting, streaming and closing, framework-free |
| [`apps/client/src/lib/create-explanation-manager.ts`](../apps/client/src/lib/create-explanation-manager.ts) | Solid adapter over it |
| [`apps/client/src/components/ExplanationSheet.tsx`](../apps/client/src/components/ExplanationSheet.tsx) | The bottom sheet and its swipe down |
| [`apps/client/src/components/settings/AiConfigurationSettings.tsx`](../apps/client/src/components/settings/AiConfigurationSettings.tsx) | The Explanation group: the language dropdown |
| [`apps/client/src/components/ReaderPage.tsx`](../apps/client/src/components/ReaderPage.tsx) | Wiring: toolbar button, keys |

The split between the class and its adapter follows [JavaScript / TypeScript](javascript-typescript.md). Selecting the text is covered by [Text selection](text-selection.md).

## Behaviour

- **Explain** is offered in the selection toolbar only when at least one AI provider is available; otherwise the button is left out (see [Chat](chat.md)). When it is offered, it closes the selection and opens the sheet straight away, showing the selected passage. The explanation streams in under it, with "Explaining…" until the first words arrive.
- The AI is given the book's title and author with the passage, and asked for a short explanation (two short paragraphs at most): what the passage means, and the context it needs from the book, without revealing anything that happens later. Spoilers were the most common flaw in otherwise accurate answers when this wasn't asked.
- **The language** comes from Settings → AI Configuration → Explanation → Language, listed only when at least one AI provider is available (see [Chat](chat.md)): English (the default), Spanish, French, Portuguese, Russian, German, Italian, Polish, Ukrainian or Dutch, the ten European languages with the most speakers, listed by approximate total speakers worldwide (native plus second language, from Ethnologue), most first. It's independent of the book's language, so a Russian novel can be explained in English. Each language is listed by its own name, so it's recognisable whatever language the app is in. The setting is kept per device.
- **Closing the sheet:** swipe down on its header (a short swipe springs back), the close button, a tap outside it, or Escape (after an open image, footnote or TOC, before leaving the reader). Closing cancels a reply still streaming.
- While the sheet is open, the page-turn keys do nothing.
- A failed request (no API key on the server, network error) shows its error in the sheet, under the passage. A reply cut off for length or declined by the AI shows a short notice.

## Design

### The server owns the prompt

The client sends the passage, title, author, a language code and the AI provider; the server builds the prompt. The prompt can change without a client release, and the request schema accepts only the listed language codes, providers and bounded text, so the endpoint can't be used as a general-purpose proxy to any of the services.

### One stream format for chat and explanation

`POST /api/explain` streams the same `ChatStreamEvent`s as `POST /api/chat`. The client reads both with one reader (`readChatEventStream`), and the manager builds the reply with the chat's `applyChatStreamEvent`, so the explanation renders with the chat's `ChatMessageContent` and skips block types the client doesn't know in the same way.

### Provider

Settings → AI Configuration → Provider picks Claude (the default), Gemini or OpenAI; the choice is kept per device and sent with each request. Which providers are offered, and when the choice is hidden, is in [Chat](chat.md). All providers stream the same `ChatStreamEvent`s, so the client never branches on the provider. The Gemini route runs `gemini-4-hydrogen` at low thinking (`EXPLAIN_GEMINI_SETUP` in `explain-settings.ts`) with the same 4,000-token cap, skips thought parts the way Claude's thinking blocks are skipped, and maps Gemini's safety finish reasons to `refusal`. The OpenAI route runs `gpt-6.3-astra` at low effort (`EXPLAIN_OPENAI_SETUP`) with the same cap; how its stream is read is in [Chat](chat.md#openai-requests). Over four runs of the experiment it never named the wrong speaker or scene, while the cheaper `gpt-6.2-sol` did four times in 40 passages. The Claude choice is recorded in [docs/claude-models.md](../docs/claude-models.md), the Gemini choice in [docs/gemini-models.md](../docs/gemini-models.md) and the OpenAI choice in [docs/openai-models.md](../docs/openai-models.md). The documents are generated by the [model experiment](model-experiment.md), which runs this same setup.

### Model and refusals

When the provider is Claude, the route calls Claude Opus 5.5 at `low` effort with `max_tokens` 4,000. In a blind comparison on ten passages from Anna Karenina, it scored 8.6–9.4 out of 10 against 6.3–7.0 for Sonnet 5.5 (low) and Haiku 5.5 (medium), and was the only one that never named the wrong speaker or scene; for a feature whose value is knowing the book, that outweighs Sonnet's lower price. Low effort keeps thinking short, so the reply starts sooner, and 4,000 tokens caps the cost of a call at about $0.08. The system prompt asks for at most two short paragraphs, since the reply streams and its length decides how long the reader waits. A passage from a novel can touch on violence or medicine, which a safety classifier may decline. Server-side refusal fallbacks (`fallbacks: "default"`) re-run a declined request on a fallback model instead of leaving the reader with nothing; only text blocks are forwarded, so fallback markers never reach the client.

### One request at a time

The manager keeps one `AbortController` per request. Closing the sheet or explaining another passage aborts the request in flight, and events or errors from an aborted request are dropped, so an old reply never shows up in a newer sheet.

Aborting closes the connection, and the server stops the model when that happens (`abortOnDisconnect`, shared with the chat route). Otherwise the model would keep generating, and billing, until the reply ended, so opening and closing the sheet quickly would pay for every full explanation.

## Invariants

- **The sheet must not re-mount while it's open.** Its `<Show>` stays non-keyed: the explanation is a new object on every streamed chunk, and a keyed `<Show>` would rebuild the sheet each time, losing a swipe in progress and the scroll position.
- **Only the header starts a swipe.** The body scrolls, and a downward drag there has to scroll the text back up. The header has `touch-action: none`, otherwise the browser claims the vertical drag as a scroll and cancels the pointer mid-swipe.
- **The close button is excluded from the swipe.** The header captures the pointer on press, which would retarget the button's click to the header.
- **`takeSelectedText` returns '' once the selection is gone.** A tap fires both `touchend` and `click` on the toolbar button; the second call finds no selection and explains nothing.

## Not supported

- Follow-up questions about an explanation; the Chat page covers open-ended questions.
- Context beyond the passage, title and author (e.g. the surrounding pages).
- Keeping explanations after the sheet closes.
- Translating the app's own interface; only the explanation follows the language setting.

## Testing

`ExplanationManager` is tested with a fake request function, covering streaming, errors, closing and replacing a request in flight. The route's prompt and request validation are tested without calling Claude. The sheet's swipe and the toolbar wiring need a browser: the screenshot script opens the sheet with a canned reply, and a swipe can be driven with Playwright's mouse; a touch swipe needs a real device.
