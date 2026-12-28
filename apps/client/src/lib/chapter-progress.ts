export type ChapterStart = { pageIndex: number; level: number };

export type PagesLeftInChapterOptions = {
  chapterStarts: ChapterStart[];
  lastVisiblePageIndex: number;
  totalPages: number;
};

// Counts the pages after the last visible one that still belong to the current chapter.
// The chapter is the deepest TOC entry starting on or before the page, the same entry
// the table of contents highlights. It ends where the next entry at the same or a
// shallower level starts, so a subsection doesn't cut its chapter short. The last
// chapter ends at the end of the book. Returns null before the first TOC entry.
export function pagesLeftInChapter({
  chapterStarts,
  lastVisiblePageIndex,
  totalPages,
}: PagesLeftInChapterOptions): number | null {
  let activeIndex = -1;
  chapterStarts.forEach((start, startIndex) => {
    if (start.pageIndex <= lastVisiblePageIndex) {
      activeIndex = startIndex;
    }
  });
  if (activeIndex < 0) {
    return null;
  }

  const activeLevel = chapterStarts[activeIndex]!.level;
  const nextChapterStart = chapterStarts
    .slice(activeIndex + 1)
    .find((start) => start.level <= activeLevel);
  const chapterEndPageIndex = nextChapterStart?.pageIndex ?? totalPages;

  // A chapter can start on the page just read, leaving nothing to count.
  return Math.max(0, chapterEndPageIndex - lastVisiblePageIndex - 1);
}
