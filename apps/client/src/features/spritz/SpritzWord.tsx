import { shortenForDisplay, fontScaleForWord, splitAtPivot } from './word-timing.ts';

// One word on a fixed centre line: the pivot letter sits in the middle column, so
// the eye doesn't move as words change.
export function SpritzWord(props: { word: string }) {
  const displayWord = () => shortenForDisplay(props.word);
  const parts = () => splitAtPivot(displayWord());
  return (
    <div class="spritz-word" style={{ 'font-size': `${2.6 * fontScaleForWord(displayWord())}rem` }}>
      <span class="spritz-word-before">{parts().before}</span>
      <span class="spritz-word-pivot">{parts().pivot}</span>
      <span class="spritz-word-after">{parts().after}</span>
    </div>
  );
}
