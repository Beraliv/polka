export const SPRITZ_SPEED_PRESETS = [150, 200, 250, 300, 350, 400, 450] as const;
export const DEFAULT_SPRITZ_WORDS_PER_MINUTE = 300;

const MILLISECONDS_PER_MINUTE = 60_000;
// Each side of the pivot shows at most this many characters. A longer side keeps the
// letters next to the pivot and an ellipsis at its outer end, so the word stays on screen.
export const MAX_SIDE_CHARACTERS = 14;
// Average glyph width in em for the reader's serif font, used to size the word to the screen.
export const GLYPH_WIDTH_EM = 0.62;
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

// The word as shown: each side of the pivot is cut to MAX_SIDE_CHARACTERS for display only.
export function displayPartsForWord(word: string): {
  before: string;
  pivot: string;
  after: string;
} {
  const { before, pivot, after } = splitAtPivot(word);
  return {
    before: keepCharactersNearPivot(before, 'end'),
    pivot,
    after: keepCharactersNearPivot(after, 'start'),
  };
}

function keepCharactersNearPivot(text: string, side: 'start' | 'end'): string {
  const characters = Array.from(text);
  if (characters.length <= MAX_SIDE_CHARACTERS) {
    return text;
  }
  const keptLength = MAX_SIDE_CHARACTERS - 1;
  return side === 'end'
    ? `…${characters.slice(-keptLength).join('')}`
    : `${characters.slice(0, keptLength).join('')}…`;
}

export function longestSideLength(parts: { before: string; after: string }): number {
  return Math.max(Array.from(parts.before).length, Array.from(parts.after).length, 1);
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
