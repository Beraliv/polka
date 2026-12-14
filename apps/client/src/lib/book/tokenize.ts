import { isNoteRef, type NoteRef, type Paragraph, type TextStyle } from './types.ts';

// Words (optionally styled) or atomic note references. Pagination and Spritz both
// read the book through this, so their word counts agree.
export type Token = { text: string; style?: TextStyle } | NoteRef;

export function splitIntoWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

export function tokenize(paragraph: Paragraph): Token[] {
  const tokens: Token[] = [];
  for (const span of paragraph) {
    if (typeof span === 'string') {
      for (const word of splitIntoWords(span)) {
        tokens.push({ text: word });
      }
    } else if (isNoteRef(span)) {
      tokens.push(span);
    } else {
      for (const word of splitIntoWords(span.text)) {
        tokens.push({ text: word, style: span.style });
      }
    }
  }
  return tokens;
}
