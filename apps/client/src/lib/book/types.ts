// raw elements
// TODO: review the names and how they relate to the PageElement types

export type Note = { title?: string; text: string };
export type NoteRef = { noteId: string; label: string };

/**
 * Inline text styling shared by every book format. The FB2 parser maps
 * <emphasis>/<strong>/<strikethrough> onto these flags; the EPUB parser maps
 * <em>/<i>/<strong>/<b>/<s>/<strike>/<del> onto the same flags. Add new fields
 * here to support more inline styles across formats.
 */
export type TextStyle = {
  italic?: boolean;
  bold?: boolean;
  strikethrough?: boolean;
};

export function hasAnyStyle(style: TextStyle): boolean {
  return Boolean(style.italic || style.bold || style.strikethrough);
}

/** A run of paragraph text carrying at least one TextStyle flag. */
export type RichText = { text: string; style: TextStyle };

export type Paragraph = (string | RichText | NoteRef)[];

export function isNoteRef(span: unknown): span is NoteRef {
  return typeof span === 'object' && span !== null && 'noteId' in span;
}

/**
 * Vertical gap produced by FB2 <empty-line/>; rendered as a fixed-height blank
 * block.
 */
export type EmptyLine = { type: typeof PageElementType.EmptyLine };
/**
 * Block-level FB2 <image l:href="#id"/> pointing at a <binary id="..."> element.
 */
export type BookImage = { type: typeof PageElementType.Image; imageId: string };
export type BookParagraph = Paragraph | EmptyLine | BookImage;

// A <binary> image decoded for rendering: data URL plus intrinsic pixel size.
export type BookImageAsset = { dataUrl: string; width: number; height: number };

export function isEmptyLine(paragraph: BookParagraph): paragraph is EmptyLine {
  return 'type' in paragraph && paragraph.type === PageElementType.EmptyLine;
}

export function isImage(paragraph: BookParagraph): paragraph is BookImage {
  return 'type' in paragraph && paragraph.type === PageElementType.Image;
}

export type SectionItem = { level?: number; title?: string; paragraphs: BookParagraph[] };

/**
 * One entry in the reader's table of contents: a title/level pair pointing at
 * the section it opens. Kept separate from SectionItem.title/level because a
 * book's authorial TOC (e.g. an EPUB's NCX/nav document) doesn't have to line
 * up with which sections carry a heading — a section can be titled without
 * being a TOC entry, or vice versa.
 */
export type TocEntry = { title: string; level: number; sectionIndex: number };

/**
 * Format-independent result of parsing a book file. Parsers that have no
 * notes or images return empty records rather than omitting the fields.
 */
export type ParsedBook = {
  title: string;
  author?: string;
  lang?: string;
  sections: SectionItem[];
  toc: TocEntry[];
  notes: Record<string, Note>;
  // Data URLs keyed by image id, referenced from BookImage paragraphs.
  images: Record<string, string>;
  // Key into `images` of the book's cover image, when the format declares one.
  coverImageId?: string;
};

// page elements

export const PageElementType = {
  EmptyLine: 'EMPTY_LINE',
  Heading: 'HEADING',
  Image: 'IMAGE',
  Paragraph: 'PARAGRAPH',
} as const;

export type PageParagraphElement = {
  content: Paragraph;
  noIndent: boolean;
  type: typeof PageElementType.Paragraph;
};

export type PageHeadingElement = {
  level: number;
  title: string;
  type: typeof PageElementType.Heading;
};

export type PageEmptyLineElement = {
  type: typeof PageElementType.EmptyLine;
};

export type PageImageElement = {
  imageHeight: number;
  imageId: string;
  type: typeof PageElementType.Image;
};

export type PageElement =
  | PageParagraphElement
  | PageHeadingElement
  | PageEmptyLineElement
  | PageImageElement;

export type Page = PageElement[];

// Solid's <Show>/<Match> `when` prop cannot narrow a discriminated union from
// a boolean condition. These helpers return the narrowed variant (or
// undefined), so `when={asPageImage(item)}` + the keyed callback child give
// the JSX a fully typed element without casts or non-null assertions.

export function asPageParagraph(element: PageElement): PageParagraphElement | undefined {
  return element.type === PageElementType.Paragraph ? element : undefined;
}

export function asPageHeading(element: PageElement): PageHeadingElement | undefined {
  return element.type === PageElementType.Heading ? element : undefined;
}

export function asPageEmptyLine(element: PageElement): PageEmptyLineElement | undefined {
  return element.type === PageElementType.EmptyLine ? element : undefined;
}

export function asPageImage(element: PageElement): PageImageElement | undefined {
  return element.type === PageElementType.Image ? element : undefined;
}
