import { describe, expect, it } from 'vitest';
import type { SectionItem } from '../../lib/book/types.ts';
import {
  buildSpritzText,
  isSentenceEnd,
  sentenceStartAtOrBefore,
  startWordNear,
} from './spritz-text.ts';

describe('isSentenceEnd', () => {
  it.each([
    ['done.', 'Next', true],
    ['really!', 'Next', true],
    ['why?', 'Next', true],
    ['wait…', 'next', true],
    ['he said.»', 'Then', true],
  ])('ends a sentence after %j followed by %j: %s', (word, nextWord, expected) => {
    expect(isSentenceEnd({ word, nextWord })).toBe(expected);
  });

  it.each([
    ['J.', 'Smith'],
    ['Л.Н.', 'Толстой'],
    ['Mr.', 'Darcy'],
    ['т.д.', 'Ну'],
    ['approx.', 'in'],
    ['3.14', 'is'],
  ])('does not end a sentence after %j followed by %j', (word, nextWord) => {
    expect(isSentenceEnd({ word, nextWord })).toBe(false);
  });

  it('ends a sentence at a period before a capital', () => {
    expect(isSentenceEnd({ word: 'ended.', nextWord: 'Then' })).toBe(true);
  });

  it('ends a sentence at the end of a block with no next word', () => {
    expect(isSentenceEnd({ word: 'ended.' })).toBe(true);
  });
});

describe('sentenceStartAtOrBefore', () => {
  it('returns the latest sentence start at or before the word', () => {
    expect(sentenceStartAtOrBefore({ sentenceStarts: [0, 4, 9], wordIndex: 6 })).toBe(4);
    expect(sentenceStartAtOrBefore({ sentenceStarts: [0, 4, 9], wordIndex: 9 })).toBe(9);
  });

  it('returns the first start for words before it', () => {
    expect(sentenceStartAtOrBefore({ sentenceStarts: [2, 5], wordIndex: 0 })).toBe(2);
  });
});

describe('buildSpritzText', () => {
  const sections: SectionItem[] = [
    {
      title: 'Chapter One',
      paragraphs: [
        ['It was a truth. ', { text: 'Universally', style: { italic: true } }, ' known.'],
        { type: 'IMAGE', imageId: 'img-1' },
        { type: 'EMPTY_LINE' },
        ['Mr. Bennet spoke. Then he left.'],
      ],
    },
    { paragraphs: [['Second section.']] },
  ];

  it('lists the words of headings and paragraphs, skipping images and empty lines', () => {
    expect(buildSpritzText({ sections }).words).toEqual([
      'Chapter',
      'One',
      'It',
      'was',
      'a',
      'truth.',
      'Universally',
      'known.',
      'Mr.',
      'Bennet',
      'spoke.',
      'Then',
      'he',
      'left.',
      'Second',
      'section.',
    ]);
  });

  it('starts a sentence at each block and after each sentence end', () => {
    const text = buildSpritzText({ sections });

    expect(text.sentenceStarts).toEqual([0, 2, 6, 8, 11, 14]);
  });

  it('marks the last word of each heading and paragraph', () => {
    const text = buildSpritzText({ sections });

    expect(text.paragraphEnds).toEqual([1, 7, 13, 15]);
  });

  it('records the first word of each section', () => {
    expect(buildSpritzText({ sections }).sectionWordStarts).toEqual([0, 14]);
  });
});

describe('startWordNear', () => {
  it('starts at the sentence the word belongs to when it begins close by', () => {
    expect(startWordNear({ sentenceStarts: [0, 10], wordIndex: 14, maxWordsBack: 25 })).toBe(10);
  });

  it('starts at the word itself when its sentence began too long ago', () => {
    expect(startWordNear({ sentenceStarts: [0], wordIndex: 40, maxWordsBack: 25 })).toBe(40);
  });
});
