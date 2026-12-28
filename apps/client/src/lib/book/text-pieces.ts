// A run of characters with no space in it (a line of dots, a long URL) has no
// place for the browser to break it, so it runs past the page edge. Such a run is
// cut into pieces with a break point between them. The text itself is unchanged:
// a break point is a `<wbr>` element, so copy, search and selection see the same text.
export const MAX_UNBROKEN_CHARACTERS = 16;

export type TextPiece = { kind: 'text'; text: string } | { kind: 'break' };

export function textPieces(text: string): TextPiece[] {
  const pieces: TextPiece[] = [];
  for (const run of text.match(/\S+|\s+/g) ?? []) {
    if (/\s/.test(run) || Array.from(run).length <= MAX_UNBROKEN_CHARACTERS) {
      pieces.push({ kind: 'text', text: run });
      continue;
    }
    const characters = Array.from(run);
    for (let start = 0; start < characters.length; start += MAX_UNBROKEN_CHARACTERS) {
      if (start > 0) {
        pieces.push({ kind: 'break' });
      }
      pieces.push({
        kind: 'text',
        text: characters.slice(start, start + MAX_UNBROKEN_CHARACTERS).join(''),
      });
    }
  }
  return pieces;
}
