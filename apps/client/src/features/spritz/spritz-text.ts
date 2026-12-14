import { tokenize } from '../../lib/book/tokenize.ts';
import { isEmptyLine, isImage, type Paragraph, type SectionItem } from '../../lib/book/types.ts';
import { spritzWordTexts } from './words.ts';

export type SpritzText = {
  words: string[];
  // Word indexes that begin a sentence, in order.
  sentenceStarts: number[];
  // Word indexes that close a paragraph or a heading.
  paragraphEnds: number[];
  // The first word of each section, so a word can be matched to its section.
  sectionWordStarts: number[];
};

// Quotes and brackets after the end mark don't change where a sentence ends.
const TRAILING_CLOSERS = /["'”’»)\]]+$/;
const LEADING_OPENERS = /^["'“‘«([]+/;
// A period after an initial or one of these abbreviations doesn't end a sentence.
const ABBREVIATIONS = new Set([
  'mr.',
  'mrs.',
  'dr.',
  'prof.',
  'см.',
  'стр.',
  'ул.',
  'г.',
  'т.д.',
  'т.п.',
]);
// Initials such as "J." or "Л.Н.".
const INITIALS = /^(\p{Lu}\.)+$/u;

export function isSentenceEnd({ word, nextWord }: { word: string; nextWord?: string }): boolean {
  const core = word.replace(TRAILING_CLOSERS, '');
  if (/[!?…]$/.test(core)) {
    return true;
  }
  if (!core.endsWith('.')) {
    return false;
  }
  if (INITIALS.test(core) || ABBREVIATIONS.has(core.toLowerCase())) {
    return false;
  }
  // A lowercase word after a period means the period was an abbreviation we don't know.
  const nextCore = nextWord?.replace(LEADING_OPENERS, '');
  return !(nextCore !== undefined && /^\p{Ll}/u.test(nextCore));
}

// The last sentence start at or before the word. Before the first start, the first sentence.
export function sentenceStartAtOrBefore({
  sentenceStarts,
  wordIndex,
}: {
  sentenceStarts: number[];
  wordIndex: number;
}): number {
  let low = 0;
  let high = sentenceStarts.length - 1;
  let answer = sentenceStarts[0] ?? 0;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (sentenceStarts[middle]! <= wordIndex) {
      answer = sentenceStarts[middle]!;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return answer;
}

// Where a Spritz session should start: the sentence the word belongs to, so a reader
// doesn't begin mid-sentence, but only when that sentence begins close by.
export function startWordNear({
  sentenceStarts,
  wordIndex,
  maxWordsBack,
}: {
  sentenceStarts: number[];
  wordIndex: number;
  maxWordsBack: number;
}): number {
  const sentenceStart = sentenceStartAtOrBefore({ sentenceStarts, wordIndex });
  return wordIndex - sentenceStart <= maxWordsBack ? sentenceStart : wordIndex;
}

function wordsOfBlock(paragraph: Paragraph): string[] {
  return spritzWordTexts(tokenize(paragraph));
}

// Headings and paragraphs are blocks: each starts a sentence and closes one.
// Images and empty lines have no words.
export function buildSpritzText({ sections }: { sections: SectionItem[] }): SpritzText {
  const words: string[] = [];
  const sentenceStarts: number[] = [];
  const paragraphEnds: number[] = [];
  const sectionWordStarts: number[] = [];

  for (const section of sections) {
    sectionWordStarts.push(words.length);
    const blocks: string[][] = [];
    if (section.title) {
      blocks.push(wordsOfBlock([section.title]));
    }
    for (const paragraph of section.paragraphs) {
      if (isImage(paragraph) || isEmptyLine(paragraph)) {
        continue;
      }
      blocks.push(wordsOfBlock(paragraph));
    }

    for (const blockWords of blocks) {
      if (blockWords.length === 0) {
        continue;
      }
      const firstIndex = words.length;
      words.push(...blockWords);
      sentenceStarts.push(firstIndex);
      paragraphEnds.push(words.length - 1);
      for (let offset = 0; offset < blockWords.length - 1; offset++) {
        if (isSentenceEnd({ word: blockWords[offset]!, nextWord: blockWords[offset + 1] })) {
          sentenceStarts.push(firstIndex + offset + 1);
        }
      }
    }
  }

  return { words, sentenceStarts, paragraphEnds, sectionWordStarts };
}
