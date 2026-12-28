import { describe, expect, it } from 'vitest';
import { pagesLeftInChapter } from './chapter-progress.ts';

describe('pagesLeftInChapter', () => {
  it('counts to the start of the next chapter', () => {
    // Pages 0-20 are chapter one; chapter two starts on page 21.
    const pagesLeft = pagesLeftInChapter({
      chapterStarts: [
        { pageIndex: 0, level: 1 },
        { pageIndex: 21, level: 1 },
      ],
      lastVisiblePageIndex: 16,
      totalPages: 449,
    });

    expect(pagesLeft).toBe(4);
  });

  it('counts to the end of the book in the last chapter', () => {
    const pagesLeft = pagesLeftInChapter({
      chapterStarts: [
        { pageIndex: 0, level: 1 },
        { pageIndex: 8, level: 1 },
      ],
      lastVisiblePageIndex: 8,
      totalPages: 10,
    });

    expect(pagesLeft).toBe(1);
  });

  it('is zero on the last page of a chapter', () => {
    const pagesLeft = pagesLeftInChapter({
      chapterStarts: [
        { pageIndex: 0, level: 1 },
        { pageIndex: 5, level: 1 },
      ],
      lastVisiblePageIndex: 4,
      totalPages: 10,
    });

    expect(pagesLeft).toBe(0);
  });

  it('does not end a chapter at one of its subsections', () => {
    const pagesLeft = pagesLeftInChapter({
      chapterStarts: [
        { pageIndex: 0, level: 1 },
        { pageIndex: 3, level: 2 },
        { pageIndex: 10, level: 1 },
      ],
      lastVisiblePageIndex: 2,
      totalPages: 20,
    });

    expect(pagesLeft).toBe(7);
  });

  it('counts within a subsection up to the next entry at its level', () => {
    const pagesLeft = pagesLeftInChapter({
      chapterStarts: [
        { pageIndex: 0, level: 1 },
        { pageIndex: 3, level: 2 },
        { pageIndex: 6, level: 2 },
        { pageIndex: 10, level: 1 },
      ],
      lastVisiblePageIndex: 4,
      totalPages: 20,
    });

    expect(pagesLeft).toBe(1);
  });

  it('returns null before the first TOC entry', () => {
    const pagesLeft = pagesLeftInChapter({
      chapterStarts: [{ pageIndex: 3, level: 1 }],
      lastVisiblePageIndex: 1,
      totalPages: 10,
    });

    expect(pagesLeft).toBeNull();
  });

  it('returns null without any TOC entries', () => {
    const pagesLeft = pagesLeftInChapter({
      chapterStarts: [],
      lastVisiblePageIndex: 1,
      totalPages: 10,
    });

    expect(pagesLeft).toBeNull();
  });
});
