import { describe, expect, it } from 'vitest';
import { MAX_UNBROKEN_CHARACTERS, textPieces } from './text-pieces.ts';

function textOf(pieces: ReturnType<typeof textPieces>): string {
  return pieces.map((piece) => (piece.kind === 'text' ? piece.text : '')).join('');
}

describe('textPieces', () => {
  it('leaves text with short words alone', () => {
    expect(textPieces('a short sentence')).toEqual([
      { kind: 'text', text: 'a' },
      { kind: 'text', text: ' ' },
      { kind: 'text', text: 'short' },
      { kind: 'text', text: ' ' },
      { kind: 'text', text: 'sentence' },
    ]);
  });

  it('puts a break point every MAX_UNBROKEN_CHARACTERS in a long run', () => {
    const run = '.'.repeat(MAX_UNBROKEN_CHARACTERS * 2 + 3);
    const pieces = textPieces(run);

    expect(pieces.map((piece) => piece.kind)).toEqual(['text', 'break', 'text', 'break', 'text']);
    expect(textOf(pieces)).toBe(run);
  });

  it('keeps the text exactly, including spaces and other whitespace', () => {
    const text = `Начало ${'x'.repeat(40)}  конец.\n${'-'.repeat(20)}`;

    expect(textOf(textPieces(text))).toBe(text);
  });

  it('counts characters, not UTF-16 units, so pairs of surrogates are not split', () => {
    const run = '😀'.repeat(MAX_UNBROKEN_CHARACTERS + 1);
    const pieces = textPieces(run);

    for (const piece of pieces) {
      if (piece.kind === 'text') {
        expect(Array.from(piece.text).length).toBeLessThanOrEqual(MAX_UNBROKEN_CHARACTERS);
      }
    }
    expect(textOf(pieces)).toBe(run);
  });
});
