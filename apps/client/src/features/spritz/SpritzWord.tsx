import { splitAtPivot } from './word-timing.ts';

// One word on a fixed line: the pivot letter sits three characters in from the left
// edge, so the eye stays on one spot as words change. The font size never changes;
// a word that runs past the right edge is cut with an ellipsis (see spritz.css).
export function SpritzWord(props: { word: string }) {
  const parts = () => splitAtPivot(props.word);
  return (
    <div class="spritz-word">
      <span class="spritz-word-lead">
        <span class="spritz-word-before">{parts().before}</span>
      </span>
      <span class="spritz-word-pivot">{parts().pivot}</span>
      <span class="spritz-word-after">{parts().after}</span>
    </div>
  );
}
