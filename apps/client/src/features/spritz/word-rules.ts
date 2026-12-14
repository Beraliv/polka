// A word has at least one letter or digit. Pagination and Spritz both use this,
// so a token counted as a word on one side is a word on the other.
const WORD_CHARACTER = /[\p{L}\p{N}]/u;

export function isSpritzWord(text: string): boolean {
  return WORD_CHARACTER.test(text);
}
