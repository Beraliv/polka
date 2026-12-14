import { tokenize } from '../../lib/book/tokenize.ts';
import { PageElementType, type Page, type PageElement } from '../../lib/book/types.ts';
import { countSpritzWords } from './words.ts';

// Counts the words the reader shows on each page, using the same rules as the
// book's word list (see spritz-text.ts), so the two always agree.
function countWordsInElement(element: PageElement): number {
  switch (element.type) {
    case PageElementType.Paragraph:
      return countSpritzWords(tokenize(element.content));
    case PageElementType.Heading:
      return countSpritzWords(tokenize([element.title]));
    case PageElementType.Image:
    case PageElementType.EmptyLine:
      return 0;
  }
}

export function countSpritzWordsPerPage(pages: Page[]): number[] {
  return pages.map((page) =>
    page.reduce((total, element) => total + countWordsInElement(element), 0),
  );
}
