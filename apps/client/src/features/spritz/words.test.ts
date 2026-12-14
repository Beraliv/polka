import { describe, expect, it } from 'vitest';
import { tokenize } from '../../lib/book/tokenize.ts';
import { countSpritzWords, spritzWordTexts } from './words.ts';

describe('spritzWordTexts', () => {
  it('splits styled and plain text into words', () => {
    const tokens = tokenize(['Hello ', { text: 'big world', style: { italic: true } }]);

    expect(spritzWordTexts(tokens)).toEqual(['Hello', 'big', 'world']);
  });

  it('drops lone dialogue dashes and other punctuation', () => {
    expect(spritzWordTexts(tokenize(['— Yes, he said .']))).toEqual(['Yes,', 'he', 'said']);
  });

  it('never counts a footnote reference as a word', () => {
    const tokens = tokenize(['word', { noteId: 'n1', label: '[1]' }, ' next']);

    expect(spritzWordTexts(tokens)).toEqual(['word', 'next']);
    expect(countSpritzWords(tokens)).toBe(2);
  });
});
