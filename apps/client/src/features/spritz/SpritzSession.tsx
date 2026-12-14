import { createEffect, createMemo, onCleanup, onMount, untrack } from 'solid-js';
import { Portal } from 'solid-js/web';
import { i18n } from '../../i18n';
import type { ReaderFeatureContext } from '../types.ts';
import { PageWordMap } from './page-word-map.ts';
import { countSpritzWordsPerPage } from './page-word-counts.ts';
import { createSpritzPlayer } from './create-spritz-player.ts';
import { saveSpritzWordsPerMinute, spritzWordsPerMinute } from './settings.ts';
import { SpritzOverlay } from './SpritzOverlay.tsx';
import { buildSpritzText, startWordNear } from './spritz-text.ts';
import { SPRITZ_SPEED_PRESETS } from './word-timing.ts';
import './spritz.css';

// A sentence begins up to this many words before the word the reader is on is
// used as the start; further back, the reader starts at the word itself.
const START_SENTENCE_WORDS_BACK = 25;

// One Spritz reading session, from opening the overlay to closing it. It exists only
// while open, so its player, keys and page claim are released by unmounting.
export function SpritzSession(props: { context: ReaderFeatureContext; onClose: () => void }) {
  const text = untrack(() => buildSpritzText({ sections: props.context.sections() }));
  const pageMap = createMemo(
    () =>
      new PageWordMap({
        pageWordCounts: countSpritzWordsPerPage(props.context.pages()),
        sectionStartPageIndexes: props.context.sectionStartPageIndexes(),
        sectionWordStarts: text.sectionWordStarts,
      }),
  );
  const startWordIndex = untrack(() =>
    startWordNear({
      sentenceStarts: text.sentenceStarts,
      wordIndex: pageMap().wordIndexAtPageStart(props.context.pageIndex()),
      maxWordsBack: START_SENTENCE_WORDS_BACK,
    }),
  );
  const { state, player } = createSpritzPlayer({ text, startWordIndex });

  // Page turns and the reader's own keys wait while this overlay is up.
  onCleanup(props.context.claimOverlay());

  // The reader's page follows the word, so the progress effect saves the position
  // and the page under the word is what the reader sees on close.
  createEffect(() => {
    if (!props.context.isReady()) {
      return;
    }
    const targetPage = pageMap().pageIndexOfWord(state().wordIndex);
    if (targetPage !== untrack(() => props.context.pageIndex())) {
      props.context.goToPage(targetPage);
    }
  });

  function changeSpeed(direction: 1 | -1) {
    const presets = SPRITZ_SPEED_PRESETS as readonly number[];
    const currentIndex = presets.indexOf(spritzWordsPerMinute());
    const nextIndex = Math.min(presets.length - 1, Math.max(0, currentIndex + direction));
    saveSpritzWordsPerMinute(presets[nextIndex]!);
  }

  function close() {
    props.context.goToPage(pageMap().pageIndexOfWord(state().wordIndex));
    props.onClose();
  }

  onMount(() => {
    const handleKey = (event: KeyboardEvent) => {
      switch (event.key) {
        case ' ':
          event.preventDefault();
          player.toggle();
          break;
        case 'ArrowRight':
          event.preventDefault();
          player.nextSentence();
          break;
        case 'ArrowLeft':
          event.preventDefault();
          player.previousSentence();
          break;
        case 'ArrowUp':
          event.preventDefault();
          changeSpeed(1);
          break;
        case 'ArrowDown':
          event.preventDefault();
          changeSpeed(-1);
          break;
        case 'Escape':
          close();
          break;
      }
    };
    document.addEventListener('keydown', handleKey);
    onCleanup(() => document.removeEventListener('keydown', handleKey));
  });

  const currentWord = () => text.words[state().wordIndex] ?? '';
  const pageNumber = () => pageMap().pageIndexOfWord(state().wordIndex) + 1;
  const progressFraction = () =>
    text.words.length > 1 ? state().wordIndex / (text.words.length - 1) : 0;
  const presets = SPRITZ_SPEED_PRESETS as readonly number[];

  return (
    <Portal>
      <SpritzOverlay
        word={currentWord()}
        isPlaying={state().isPlaying}
        hasReachedEnd={state().hasReachedEnd}
        progressFraction={progressFraction()}
        pageLabel={i18n('spritz.pageOfTotal', {
          page: String(pageNumber()),
          total: String(props.context.pages().length),
        })}
        speedLabel={i18n('spritz.speedValue', { wpm: String(spritzWordsPerMinute()) })}
        canSlowDown={presets.indexOf(spritzWordsPerMinute()) > 0}
        canSpeedUp={presets.indexOf(spritzWordsPerMinute()) < presets.length - 1}
        onToggle={() => player.toggle()}
        onPreviousSentence={() => player.previousSentence()}
        onNextSentence={() => player.nextSentence()}
        onSlowDown={() => changeSpeed(-1)}
        onSpeedUp={() => changeSpeed(1)}
        onClose={close}
      />
    </Portal>
  );
}
