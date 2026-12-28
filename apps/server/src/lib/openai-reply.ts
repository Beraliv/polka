import type OpenAI from 'openai';
import type { ChatMessage, ChatStopReason, ChatStreamEvent } from '@polka/shared';

// OpenAI's strongest model, matching how Claude and Gemini are used for chat.
// Pick a cheaper tier here if cost matters more than answer quality.
export const OPENAI_CHAT_MODEL = 'gpt-6.3-astra';

export type OpenaiEffort = 'low' | 'medium' | 'high';

export type OpenaiUsage = {
  inputTokens: number;
  outputTokens: number;
  thinkingTokens: number;
};

type IncompleteReason = NonNullable<OpenAI.Responses.Response['incomplete_details']>['reason'];

export function toOpenaiStopReason(incompleteReason: IncompleteReason): ChatStopReason {
  // The content filter interrupting a reply is the equivalent of Claude's
  // `refusal` stop reason. Every other reason means the reply was cut short.
  return incompleteReason === 'content_filter' ? 'refusal' : 'max_tokens';
}

function toOpenaiInput(messages: ChatMessage[]): OpenAI.Responses.EasyInputMessage[] {
  return messages.map(({ role, content }) => ({
    role,
    content: content.map((block) => block.text).join('\n\n'),
  }));
}

function toUsage(usage: OpenAI.Responses.ResponseUsage | null | undefined): OpenaiUsage {
  const thinkingTokens = usage?.output_tokens_details.reasoning_tokens ?? 0;
  return {
    inputTokens: usage?.input_tokens ?? 0,
    // OpenAI counts reasoning inside the output tokens; they are split here so
    // a cost that adds both doesn't bill the reasoning twice.
    outputTokens: (usage?.output_tokens ?? 0) - thinkingTokens,
    thinkingTokens,
  };
}

/**
 * Streams an OpenAI reply as the same events Claude's reply produces, so the
 * client reads both the same way. Reasoning is never forwarded, as with
 * Claude's thinking blocks.
 *
 * `effort` is required: reasoning counts against `maxOutputTokens`, and the
 * models default to medium, which leaves less of the cap for the answer.
 * `onUsage` receives the token counts of the finished reply, for the model
 * experiment's cost figures.
 */
export async function* streamOpenaiReply({
  client,
  system,
  messages,
  maxOutputTokens,
  signal,
  model = OPENAI_CHAT_MODEL,
  effort,
  onUsage,
}: {
  client: OpenAI;
  system: string;
  messages: ChatMessage[];
  maxOutputTokens: number;
  signal: AbortSignal;
  model?: string;
  effort: OpenaiEffort;
  onUsage?: (usage: OpenaiUsage) => void;
}): AsyncGenerator<ChatStreamEvent> {
  const stream = await client.responses.create(
    {
      model,
      instructions: system,
      input: toOpenaiInput(messages),
      max_output_tokens: maxOutputTokens,
      reasoning: { effort },
      // OpenAI keeps responses for 30 days by default. The app sends the whole
      // conversation each time, so it never needs them.
      store: false,
      stream: true,
    },
    { signal },
  );

  let hasTextBlock = false;
  let hasRefused = false;
  for await (const event of stream) {
    switch (event.type) {
      case 'response.output_text.delta':
        // The first text opens the block, as Claude's content_block_start does,
        // so every later delta has a block to append to.
        if (!hasTextBlock) {
          hasTextBlock = true;
          yield { type: 'block_start', block: { type: 'text', text: '' } };
        }
        yield { type: 'text_delta', text: event.delta };
        break;
      // A refusal arrives as its own kind of content in a reply that still
      // completes normally. The client shows its own notice for one.
      case 'response.refusal.delta':
      case 'response.refusal.done':
        hasRefused = true;
        break;
      case 'response.completed':
        onUsage?.(toUsage(event.response.usage));
        yield { type: 'message_end', stopReason: hasRefused ? 'refusal' : 'end_turn' };
        return;
      case 'response.incomplete':
        onUsage?.(toUsage(event.response.usage));
        yield {
          type: 'message_end',
          stopReason: hasRefused
            ? 'refusal'
            : toOpenaiStopReason(event.response.incomplete_details?.reason),
        };
        return;
      case 'response.failed':
        throw new Error(event.response.error?.message ?? 'OpenAI failed to answer');
      case 'error':
        throw new Error(event.message);
    }
  }
  // Text is provisional until one of the closing events above, so a stream that
  // just stops must not look like a finished answer.
  throw new Error('The reply from OpenAI ended early');
}
