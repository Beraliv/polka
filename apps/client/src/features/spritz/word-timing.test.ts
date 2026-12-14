import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SPRITZ_WORDS_PER_MINUTE,
  MAX_SIDE_CHARACTERS,
  SPRITZ_SPEED_PRESETS,
  delayForWord,
  displayPartsForWord,
  longestSideLength,
  pivotIndex,
  splitAtPivot,
} from './word-timing.ts';

const plain = { endsSentence: false, endsParagraph: false };

describe('delayForWord', () => {
  it('is the base rate for an ordinary word', () => {
    expect(delayForWord({ word: 'house', wordsPerMinute: 300, ...plain })).toBe(200);
  });

  it('pauses longer at a comma and at the end of a sentence or paragraph', () => {
    expect(delayForWord({ word: 'well,', wordsPerMinute: 300, ...plain })).toBe(260);
    expect(
      delayForWord({ word: 'end.', wordsPerMinute: 300, endsSentence: true, endsParagraph: false }),
    ).toBe(400);
    expect(
      delayForWord({ word: 'end.', wordsPerMinute: 300, endsSentence: true, endsParagraph: true }),
    ).toBe(500);
  });

  it('lengthens long words, capped at 1.5x', () => {
    expect(delayForWord({ word: 'extraordinarily', wordsPerMinute: 300, ...plain })).toBe(300);
  });

  it('scales with the speed', () => {
    expect(delayForWord({ word: 'house', wordsPerMinute: 600, ...plain })).toBe(100);
  });
});

describe('pivotIndex', () => {
  it.each([
    ['a', 0],
    ['cat', 1],
    ['house', 1],
    ['sitting', 2],
    ['wonderfully', 3],
    ['extraordinarily', 4],
  ])('pivots %s on letter %i', (word, expected) => {
    expect(pivotIndex(word)).toBe(expected);
  });

  it('ignores punctuation around the letters', () => {
    expect(pivotIndex('«Привет,')).toBe(3);
  });
});

describe('splitAtPivot', () => {
  it('splits the word around the pivot letter', () => {
    expect(splitAtPivot('house')).toEqual({ before: 'h', pivot: 'o', after: 'use' });
  });
});

describe('displayPartsForWord', () => {
  it('shows a short word whole', () => {
    expect(displayPartsForWord('house')).toEqual({ before: 'h', pivot: 'o', after: 'use' });
  });

  it('keeps the letters next to the pivot and ellipsises the outer end of a long side', () => {
    const parts = displayPartsForWord('ивановско-штраусовско-ренановское');

    expect(parts.pivot).toBe('о');
    expect(Array.from(parts.before)).toHaveLength(4);
    expect(Array.from(parts.after)).toHaveLength(MAX_SIDE_CHARACTERS);
    expect(parts.after.endsWith('…')).toBe(true);
  });

  it('never leaves a side longer than the limit', () => {
    expect(longestSideLength(displayPartsForWord('антидисестаблишментаризм'))).toBeLessThanOrEqual(
      MAX_SIDE_CHARACTERS,
    );
  });
});

describe('speed presets', () => {
  it('offers 150 to 450 in steps of 50, with 300 as the default', () => {
    expect([...SPRITZ_SPEED_PRESETS]).toEqual([150, 200, 250, 300, 350, 400, 450]);
    expect(SPRITZ_SPEED_PRESETS).toContain(DEFAULT_SPRITZ_WORDS_PER_MINUTE);
  });
});
