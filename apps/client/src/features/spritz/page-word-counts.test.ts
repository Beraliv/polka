import { describe, expect, it } from 'vitest';
import { PageElementType, type Page } from '../../lib/book/types.ts';
import { countSpritzWordsPerPage } from './page-word-counts.ts';

describe('countSpritzWordsPerPage', () => {
  it('counts headings, paragraphs and styled text, but not images, empty lines or footnotes', () => {
    const pages: Page[] = [
      [
        { type: PageElementType.Heading, level: 1, title: 'Chapter One' },
        {
          type: PageElementType.Paragraph,
          noIndent: false,
          content: [
            'Plain ',
            { text: 'styled', style: { bold: true } },
            ' word',
            { noteId: 'n1', label: '[1]' },
          ],
        },
      ],
      [{ type: PageElementType.Image, imageHeight: 100, imageId: 'img-1' }],
      [{ type: PageElementType.EmptyLine }],
    ];

    expect(countSpritzWordsPerPage(pages)).toEqual([5, 0, 0]);
  });
});
