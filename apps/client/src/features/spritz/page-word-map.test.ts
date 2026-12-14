import { describe, expect, it } from 'vitest';
import { PageWordMap } from './page-word-map.ts';

// Two sections: section 0 has pages 0-2 (page 1 is an image, with no words) and
// section 1 has pages 3-4.
const map = new PageWordMap({
  pageWordCounts: [5, 0, 4, 6, 3],
  sectionStartPageIndexes: [0, 3],
  sectionWordStarts: [0, 9],
});

describe('PageWordMap', () => {
  it('gives the first word of each page', () => {
    expect(map.wordIndexAtPageStart(0)).toBe(0);
    expect(map.wordIndexAtPageStart(2)).toBe(5);
    expect(map.wordIndexAtPageStart(4)).toBe(15);
  });

  it('finds the page that shows a word', () => {
    expect(map.pageIndexOfWord(0)).toBe(0);
    expect(map.pageIndexOfWord(4)).toBe(0);
    expect(map.pageIndexOfWord(5)).toBe(2);
    expect(map.pageIndexOfWord(9)).toBe(3);
    expect(map.pageIndexOfWord(14)).toBe(3);
    expect(map.pageIndexOfWord(17)).toBe(4);
  });

  it('never picks a page with no words', () => {
    expect(map.pageIndexOfWord(5)).not.toBe(1);
  });

  it('clamps out-of-range pages and words', () => {
    expect(map.wordIndexAtPageStart(99)).toBe(15);
    expect(map.pageIndexOfWord(-1)).toBe(0);
    expect(map.pageIndexOfWord(999)).toBe(4);
  });
});
