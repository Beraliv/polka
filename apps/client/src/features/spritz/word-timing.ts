export const SPRITZ_SPEED_PRESETS = [150, 200, 250, 300, 350, 400, 450] as const;
export const DEFAULT_SPRITZ_WORDS_PER_MINUTE = 300;

const MILLISECONDS_PER_MINUTE = 60_000;
// Letters per side of the pivot that fit at full size on a phone; longer words shrink.
const MAX_SIDE_CHARACTERS = 11;
const MIN_FONT_SCALE = 0.5;
// Longer tokens (URLs, very long compounds) are shortened for display only.
const MAX_DISPLAY_CHARACTERS = 28;
const LONG_WORD_LENGTH = 8;
const MAX_LONG_WORD_MULTIPLIER = 1.5;
const CLAUSE_PAUSE_MULTIPLIER = 1.3;
const SENTENCE_PAUSE_MULTIPLIER = 2;
const PARAGRAPH_PAUSE_MULTIPLIER = 2.5;

const CORE_CHARACTER = /[\p{L}\p{N}]/u;
const TRAILING_CLOSERS = /["'”’»)\]]+$/;

// The letters of a word without the punctuation around them, as code-point indexes.
function coreBounds(characters: string[]): { start: number; end: number } {
  const start = characters.findIndex((character) => CORE_CHARACTER.test(character));
  if (start === -1) {
    return { start: 0, end: characters.length };
  }
  let end = characters.length;
  while (end > start && !CORE_CHARACTER.test(characters[end - 1]!)) {
    end -= 1;
  }
  return { start, end };
}

// Where the eye lands in a word, by its letter count: the usual optimal recognition point.
function pivotOffsetInCore(coreLength: number): number {
  if (coreLength <= 1) {
    return 0;
  }
  if (coreLength <= 5) {
    return 1;
  }
  if (coreLength <= 9) {
    return 2;
  }
  if (coreLength <= 13) {
    return 3;
  }
  return 4;
}

export function pivotIndex(word: string): number {
  const characters = Array.from(word);
  const { start, end } = coreBounds(characters);
  const coreLength = end - start;
  if (coreLength === 0) {
    return 0;
  }
  return start + Math.min(pivotOffsetInCore(coreLength), coreLength - 1);
}

export function splitAtPivot(word: string): { before: string; pivot: string; after: string } {
  const characters = Array.from(word);
  const index = pivotIndex(word);
  return {
    before: characters.slice(0, index).join(''),
    pivot: characters[index] ?? '',
    after: characters.slice(index + 1).join(''),
  };
}

// Scales the word so the longer side of the pivot fits, but never below half size.
export function fontScaleForWord(word: string): number {
  const { before, after } = splitAtPivot(word);
  const longestSide = Math.max(Array.from(before).length, Array.from(after).length);
  if (longestSide <= MAX_SIDE_CHARACTERS) {
    return 1;
  }
  return Math.max(MIN_FONT_SCALE, MAX_SIDE_CHARACTERS / longestSide);
}

export function shortenForDisplay(word: string): string {
  const characters = Array.from(word);
  if (characters.length <= MAX_DISPLAY_CHARACTERS) {
    return word;
  }
  const headLength = Math.ceil((MAX_DISPLAY_CHARACTERS - 1) / 2);
  const tailLength = MAX_DISPLAY_CHARACTERS - 1 - headLength;
  return `${characters.slice(0, headLength).join('')}…${characters.slice(-tailLength).join('')}`;
}

function pauseMultiplier({
  word,
  endsSentence,
  endsParagraph,
}: {
  word: string;
  endsSentence: boolean;
  endsParagraph: boolean;
}): number {
  if (endsParagraph) {
    return PARAGRAPH_PAUSE_MULTIPLIER;
  }
  if (endsSentence) {
    return SENTENCE_PAUSE_MULTIPLIER;
  }
  return /[,;:]$/.test(word.replace(TRAILING_CLOSERS, '')) ? CLAUSE_PAUSE_MULTIPLIER : 1;
}

function longWordMultiplier(coreLength: number): number {
  if (coreLength <= LONG_WORD_LENGTH) {
    return 1;
  }
  return Math.min(MAX_LONG_WORD_MULTIPLIER, 1 + 0.1 * (coreLength - LONG_WORD_LENGTH));
}

// The base rate is 60000 / wpm. Pauses lengthen a word, so the average speed is a
// little slower than the chosen rate.
export function delayForWord({
  word,
  wordsPerMinute,
  endsSentence,
  endsParagraph,
}: {
  word: string;
  wordsPerMinute: number;
  endsSentence: boolean;
  endsParagraph: boolean;
}): number {
  const characters = Array.from(word);
  const { start, end } = coreBounds(characters);
  const multiplier =
    pauseMultiplier({ word, endsSentence, endsParagraph }) * longWordMultiplier(end - start);
  return Math.round((MILLISECONDS_PER_MINUTE / wordsPerMinute) * multiplier);
}
