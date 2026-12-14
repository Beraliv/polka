// @vitest-environment node

import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchFeatures } from './fetchFeatures.ts';

vi.mock('../../store/books.ts', () => ({
  store: { serverUrl: 'http://store-server.test' },
}));

function mockFetchResponse(response: { ok: boolean; body?: unknown }) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: response.ok,
      json: () => Promise.resolve(response.body),
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchFeatures', () => {
  it('returns the feature ids the server lists', async () => {
    mockFetchResponse({ ok: true, body: { features: ['spritz'] } });

    await expect(fetchFeatures()).resolves.toEqual(['spritz']);
  });

  it('drops ids this client does not know', async () => {
    mockFetchResponse({ ok: true, body: { features: ['spritz', 'future-thing'] } });

    await expect(fetchFeatures()).resolves.toEqual(['spritz']);
  });

  it('returns null when the server cannot be asked, so the list stays unknown', async () => {
    mockFetchResponse({ ok: false });

    await expect(fetchFeatures()).resolves.toBeNull();
  });

  it('returns null when the payload is malformed', async () => {
    mockFetchResponse({ ok: true, body: { features: 'spritz' } });

    await expect(fetchFeatures()).resolves.toBeNull();
  });
});
