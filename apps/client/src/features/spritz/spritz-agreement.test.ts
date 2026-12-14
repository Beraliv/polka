import { describe, expect, it } from 'vitest';
import { tokenize, type Token } from '../../lib/book/tokenize.ts';
import type { SectionItem } from '../../lib/book/types.ts';
import { buildSpritzText } from './spritz-text.ts';
import { PageWordMap } from './page-word-map.ts';
import { countSpritzWords } from './words.ts';

// A stand-in for the reader's pager: each block is cut into pages of `tokensPerPage`
// tokens, pages never cross a section, and an image takes a page of its own.
function paginate({ sections, tokensPerPage }: { sections: SectionItem[]; tokensPerPage: number }) {
  const pages: { tokens: Token[] }[] = [];
  const sectionStartPageIndexes: number[] = [];
  for (const section of sections) {
    sectionStartPageIndexes.push(pages.length);
    const blocks: Token[][] = [];
    if (section.title) {
      blocks.push(tokenize([section.title]));
    }
    for (const paragraph of section.paragraphs) {
      if ('type' in paragraph && paragraph.type === 'IMAGE') {
        pages.push({ tokens: [] });
        continue;
      }
      if ('type' in paragraph && paragraph.type === 'EMPTY_LINE') {
        continue;
      }
      blocks.push(tokenize(paragraph));
    }
    for (const blockTokens of blocks) {
      for (let start = 0; start < blockTokens.length; start += tokensPerPage) {
        pages.push({ tokens: blockTokens.slice(start, start + tokensPerPage) });
      }
    }
  }
  return { pages, sectionStartPageIndexes };
}

const sections: SectionItem[] = [
  {
    title: 'Part One',
    paragraphs: [
      [
        'Plain words, ',
        { text: 'styled words', style: { italic: true } },
        ' and a footnote',
        { noteId: 'n1', label: '[1]' },
        ' here.',
      ],
      ['— A dash opens this line. — Then two more words.'],
      { type: 'IMAGE', imageId: 'img-1' },
      { type: 'EMPTY_LINE' },
      ['After the picture.'],
    ],
  },
  { paragraphs: [['A second section, with a few words in it.']] },
  { title: 'Part Three', paragraphs: [[' — ']] },
];

describe('page word counts agree with the word list', () => {
  const text = buildSpritzText({ sections });

  for (const tokensPerPage of [1, 2, 3, 5, 8, 13]) {
    it(`agrees at ${tokensPerPage} tokens per page`, () => {
      const { pages, sectionStartPageIndexes } = paginate({ sections, tokensPerPage });
      const map = new PageWordMap({
        pageWordCounts: pages.map((page) => countSpritzWords(page.tokens)),
        sectionStartPageIndexes,
        sectionWordStarts: text.sectionWordStarts,
      });

      expect(pages.reduce((total, page) => total + countSpritzWords(page.tokens), 0)).toBe(
        text.words.length,
      );

      text.words.forEach((_, wordIndex) => {
        const page = map.pageIndexOfWord(wordIndex);
        const word = map.wordIndexAtPageStart(page);
        expect(wordIndex).toBeGreaterThanOrEqual(word);
        expect(wordIndex).toBeLessThan(word + countSpritzWords(pages[page]!.tokens));
      });
    });
  }

  it('never places a word on a page of another section', () => {
    const { pages, sectionStartPageIndexes } = paginate({ sections, tokensPerPage: 3 });
    const map = new PageWordMap({
      pageWordCounts: pages.map((page) => countSpritzWords(page.tokens)),
      sectionStartPageIndexes,
      sectionWordStarts: text.sectionWordStarts,
    });
    text.sectionWordStarts.forEach((sectionStart, sectionIndex) => {
      const nextSectionStart = text.sectionWordStarts[sectionIndex + 1] ?? text.words.length;
      for (let wordIndex = sectionStart; wordIndex < nextSectionStart; wordIndex++) {
        const page = map.pageIndexOfWord(wordIndex);
        expect(page).toBeGreaterThanOrEqual(sectionStartPageIndexes[sectionIndex]!);
      }
    });
  });
});
