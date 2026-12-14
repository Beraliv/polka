import { displayPartsForWord, GLYPH_WIDTH_EM, longestSideLength } from './word-timing.ts';

// The word's size is capped by the phone width: both sides of the pivot must fit
// in half the screen, so a long word is drawn smaller, but never past the screen edge.
const FULL_SIZE_REM = 2.6;
const SCREEN_PADDING = '3rem';

// One word on a fixed centre line: the pivot letter sits in the middle column, so
// the eye doesn't move as words change.
export function SpritzWord(props: { word: string }) {
  const parts = () => displayPartsForWord(props.word);
  const fontSize = () =>
    `min(${FULL_SIZE_REM}rem, calc((100vw - ${SCREEN_PADDING}) / ${2 * GLYPH_WIDTH_EM * longestSideLength(parts())}))`;
  return (
    <div class="spritz-word" style={{ 'font-size': fontSize() }}>
      <span class="spritz-word-before">{parts().before}</span>
      <span class="spritz-word-pivot">{parts().pivot}</span>
      <span class="spritz-word-after">{parts().after}</span>
    </div>
  );
}
