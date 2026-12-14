import type { Token } from '../../lib/book/tokenize.ts';
import { isNoteRef } from '../../lib/book/types.ts';
import { isSpritzWord } from './word-rules.ts';

// Words as the text of each token. A footnote reference is never a word, and a token
// without a letter or digit (a lone dialogue dash) is laid out with the text but
// not shown on its own.
export function spritzWordTexts(tokens: Token[]): string[] {
  return tokens.flatMap((token) =>
    isNoteRef(token) || !isSpritzWord(token.text) ? [] : [token.text],
  );
}

export function countSpritzWords(tokens: Token[]): number {
  return spritzWordTexts(tokens).length;
}
