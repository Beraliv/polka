import { describe, expect, it, vi } from 'vitest';
import type OpenAI from 'openai';
import type { ChatStreamEvent } from '@polka/shared';
import { streamOpenaiReply, toOpenaiStopReason, type OpenaiUsage } from './openai-reply.ts';

// Only `responses.create` is used, so the fake supplies just that.
function fakeClient(streamEvents: unknown[]) {
  async function* iterate() {
    yield* streamEvents;
  }
  const create = vi.fn(async (_params: object) => iterate());
  return { client: { responses: { create } } as unknown as OpenAI, create };
}

type CollectOptions = {
  client: OpenAI;
  onUsage?: (usage: OpenaiUsage) => void;
};

async function collect({ client, onUsage }: CollectOptions): Promise<ChatStreamEvent[]> {
  const events: ChatStreamEvent[] = [];
  for await (const event of streamOpenaiReply({
    client,
    system: 'system',
    messages: [
      { role: 'user', content: [{ type: 'text', text: 'Hi' }] },
      { role: 'assistant', content: [{ type: 'text', text: 'Hello' }] },
      { role: 'user', content: [{ type: 'text', text: 'Who wrote it?' }] },
    ],
    maxOutputTokens: 100,
    effort: 'low',
    signal: new AbortController().signal,
    onUsage,
  })) {
    events.push(event);
  }
  return events;
}

const completed = { type: 'response.completed', response: {} };

describe('toOpenaiStopReason', () => {
  it.each([
    ['max_output_tokens', 'max_tokens'],
    ['content_filter', 'refusal'],
    [undefined, 'max_tokens'],
  ] as const)('maps %s to %s', (reason, expected) => {
    expect(toOpenaiStopReason(reason)).toBe(expected);
  });
});

describe('streamOpenaiReply', () => {
  it('streams text as one block, skipping reasoning', async () => {
    const { client } = fakeClient([
      { type: 'response.reasoning_text.delta', delta: 'Thinking…' },
      { type: 'response.output_text.delta', delta: 'Leo' },
      { type: 'response.output_text.delta', delta: ' Tolstoy' },
      completed,
    ]);

    expect(await collect({ client })).toEqual([
      { type: 'block_start', block: { type: 'text', text: '' } },
      { type: 'text_delta', text: 'Leo' },
      { type: 'text_delta', text: ' Tolstoy' },
      { type: 'message_end', stopReason: 'end_turn' },
    ]);
  });

  it('sends the conversation without storing it at OpenAI', async () => {
    const { client, create } = fakeClient([completed]);
    await collect({ client });

    expect(create.mock.calls[0]![0]).toMatchObject({
      store: false,
      instructions: 'system',
      reasoning: { effort: 'low' },
      max_output_tokens: 100,
      input: [
        { role: 'user', content: 'Hi' },
        { role: 'assistant', content: 'Hello' },
        { role: 'user', content: 'Who wrote it?' },
      ],
    });
  });

  it('reports a refusal, which completes like a normal reply', async () => {
    const { client } = fakeClient([
      { type: 'response.refusal.delta', delta: "I can't help" },
      completed,
    ]);

    expect(await collect({ client })).toEqual([{ type: 'message_end', stopReason: 'refusal' }]);
  });

  it('reports a reply cut off at the token cap', async () => {
    const { client } = fakeClient([
      {
        type: 'response.incomplete',
        response: { incomplete_details: { reason: 'max_output_tokens' } },
      },
    ]);

    expect(await collect({ client })).toEqual([{ type: 'message_end', stopReason: 'max_tokens' }]);
  });

  it('counts reasoning apart from the output tokens', async () => {
    const onUsage = vi.fn();
    const { client } = fakeClient([
      {
        type: 'response.completed',
        response: {
          usage: {
            input_tokens: 200,
            output_tokens: 500,
            output_tokens_details: { reasoning_tokens: 350 },
          },
        },
      },
    ]);
    await collect({ client, onUsage });

    expect(onUsage).toHaveBeenCalledWith({
      inputTokens: 200,
      outputTokens: 150,
      thinkingTokens: 350,
    });
  });

  it.each([
    [{ type: 'response.failed', response: { error: { message: 'Server error' } } }, 'Server error'],
    [{ type: 'error', message: 'Quota exceeded' }, 'Quota exceeded'],
    [{ type: 'response.output_text.delta', delta: 'Leo' }, 'ended early'],
  ])('throws when the stream closes with %o', async (lastEvent, message) => {
    const { client } = fakeClient([lastEvent]);

    await expect(collect({ client })).rejects.toThrow(message);
  });
});
