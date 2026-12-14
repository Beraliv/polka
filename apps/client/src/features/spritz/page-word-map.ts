// Maps words to the pages that show them and back. Counts are per section, so a
// counting mistake in one section can't shift the words of the next.
export class PageWordMap {
  readonly #firstWordIndexes: number[];

  constructor({
    pageWordCounts,
    sectionStartPageIndexes,
    sectionWordStarts,
  }: {
    pageWordCounts: number[];
    sectionStartPageIndexes: number[];
    sectionWordStarts: number[];
  }) {
    this.#firstWordIndexes = Array.from({ length: pageWordCounts.length }, () => 0);
    sectionStartPageIndexes.forEach((sectionFirstPage, sectionIndex) => {
      const sectionEndPage = sectionStartPageIndexes[sectionIndex + 1] ?? pageWordCounts.length;
      let nextWordIndex = sectionWordStarts[sectionIndex] ?? 0;
      for (let pageIndex = sectionFirstPage; pageIndex < sectionEndPage; pageIndex++) {
        this.#firstWordIndexes[pageIndex] = nextWordIndex;
        nextWordIndex += pageWordCounts[pageIndex] ?? 0;
      }
    });
  }

  // A page with no words (an image, an empty line) shares the first word of the page after it.
  wordIndexAtPageStart(pageIndex: number): number {
    if (this.#firstWordIndexes.length === 0) {
      return 0;
    }
    const clampedPage = Math.min(Math.max(pageIndex, 0), this.#firstWordIndexes.length - 1);
    return this.#firstWordIndexes[clampedPage]!;
  }

  // The last page whose first word is at or before the word. A page with no words
  // shares its first word with the page after it, so the search picks that page.
  pageIndexOfWord(wordIndex: number): number {
    let low = 0;
    let high = this.#firstWordIndexes.length - 1;
    let answer = 0;
    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      if (this.#firstWordIndexes[middle]! <= wordIndex) {
        answer = middle;
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }
    return answer;
  }
}
