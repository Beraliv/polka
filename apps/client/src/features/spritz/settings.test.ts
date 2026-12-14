// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { DEFAULT_SPRITZ_WORDS_PER_MINUTE } from './word-timing.ts';
import { parseStoredEnabled, parseStoredWordsPerMinute } from './settings.ts';

describe('parseStoredEnabled', () => {
  it('is on only for a stored true', () => {
    expect(parseStoredEnabled(true)).toBe(true);
    expect(parseStoredEnabled('true')).toBe(false);
    expect(parseStoredEnabled(undefined)).toBe(false);
  });
});

describe('parseStoredWordsPerMinute', () => {
  it('keeps a stored preset', () => {
    expect(parseStoredWordsPerMinute(400)).toBe(400);
  });

  it('falls back to the default for anything that is not a preset', () => {
    expect(parseStoredWordsPerMinute(275)).toBe(DEFAULT_SPRITZ_WORDS_PER_MINUTE);
    expect(parseStoredWordsPerMinute('400')).toBe(DEFAULT_SPRITZ_WORDS_PER_MINUTE);
    expect(parseStoredWordsPerMinute(undefined)).toBe(DEFAULT_SPRITZ_WORDS_PER_MINUTE);
  });
});
