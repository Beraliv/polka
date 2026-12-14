import { Show } from 'solid-js';
import { i18n } from '../../i18n';
import { CloseIcon } from '../../components/CloseIcon.tsx';
import { SpritzWord } from './SpritzWord.tsx';
import {
  MinusIcon,
  NextSentenceIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  PreviousSentenceIcon,
} from './SpritzIcons.tsx';

export type SpritzOverlayProps = {
  word: string;
  isPlaying: boolean;
  hasReachedEnd: boolean;
  progressFraction: number;
  pageLabel: string;
  speedLabel: string;
  canSlowDown: boolean;
  canSpeedUp: boolean;
  onToggle: () => void;
  onPreviousSentence: () => void;
  onNextSentence: () => void;
  onSlowDown: () => void;
  onSpeedUp: () => void;
  onClose: () => void;
};

// Presentation only: the session owns the player, the keys and the page.
export function SpritzOverlay(props: SpritzOverlayProps) {
  return (
    <div
      class="spritz-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={i18n('reader.spritzTooltip')}
    >
      <div class="spritz-header">
        <span class="spritz-page">{props.pageLabel}</span>
        <button
          class="icon-btn"
          onClick={props.onClose}
          title={i18n('spritz.close')}
          aria-label={i18n('spritz.close')}
        >
          <CloseIcon />
        </button>
      </div>

      {/* Tapping the word starts or stops it, since a phone has no spare key. */}
      <div class="spritz-stage" onClick={props.onToggle}>
        <SpritzWord word={props.word} />
        <Show when={props.hasReachedEnd}>
          <p class="spritz-end">{i18n('spritz.endOfBook')}</p>
        </Show>
      </div>

      <div class="spritz-progress" aria-hidden="true">
        <div class="spritz-progress-fill" style={{ width: `${props.progressFraction * 100}%` }} />
      </div>

      <div class="spritz-controls">
        <button
          class="icon-btn"
          onClick={props.onPreviousSentence}
          title={i18n('spritz.previousSentence')}
          aria-label={i18n('spritz.previousSentence')}
        >
          <PreviousSentenceIcon />
        </button>
        <button
          class="icon-btn spritz-play"
          onClick={props.onToggle}
          disabled={props.hasReachedEnd && !props.isPlaying}
          title={props.isPlaying ? i18n('spritz.pause') : i18n('spritz.play')}
          aria-label={props.isPlaying ? i18n('spritz.pause') : i18n('spritz.play')}
        >
          <Show when={props.isPlaying} fallback={<PlayIcon />}>
            <PauseIcon />
          </Show>
        </button>
        <button
          class="icon-btn"
          onClick={props.onNextSentence}
          title={i18n('spritz.nextSentence')}
          aria-label={i18n('spritz.nextSentence')}
        >
          <NextSentenceIcon />
        </button>
      </div>

      <div class="spritz-speed">
        <button
          class="icon-btn"
          onClick={props.onSlowDown}
          disabled={!props.canSlowDown}
          title={i18n('spritz.slower')}
          aria-label={i18n('spritz.slower')}
        >
          <MinusIcon />
        </button>
        <span class="spritz-speed-value">{props.speedLabel}</span>
        <button
          class="icon-btn"
          onClick={props.onSpeedUp}
          disabled={!props.canSpeedUp}
          title={i18n('spritz.faster')}
          aria-label={i18n('spritz.faster')}
        >
          <PlusIcon />
        </button>
      </div>
    </div>
  );
}
