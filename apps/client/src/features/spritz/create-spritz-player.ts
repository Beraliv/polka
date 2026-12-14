import { createEffect, createSignal, onCleanup, untrack, type Accessor } from 'solid-js';
import { spritzWordsPerMinute } from './settings.ts';
import { SpritzPlayer, type SpritzState } from './spritz-player.ts';
import type { SpritzText } from './spritz-text.ts';
import { createWakeLock } from './wake-lock.ts';

// Connects a SpritzPlayer to Solid: its state becomes a signal, the speed setting
// reaches the player, and playback pauses when the page is hidden (a locked
// iPhone, a switched tab). The player is disposed with the owning component.
export function createSpritzPlayer({
  text,
  startWordIndex,
}: {
  text: SpritzText;
  startWordIndex: number;
}): { state: Accessor<SpritzState>; player: SpritzPlayer } {
  const player = new SpritzPlayer({
    words: text.words,
    sentenceStarts: text.sentenceStarts,
    paragraphEnds: text.paragraphEnds,
    wordsPerMinute: untrack(spritzWordsPerMinute),
    startWordIndex,
  });
  const [state, setState] = createSignal(player.getSnapshot());
  const unsubscribe = player.subscribe(() => setState(player.getSnapshot()));

  const wakeLock = createWakeLock();
  createEffect(() => {
    if (state().isPlaying) {
      void wakeLock.request();
    } else {
      void wakeLock.release();
    }
  });

  createEffect(() => player.setWordsPerMinute(spritzWordsPerMinute()));

  const pauseWhenHidden = () => {
    if (document.hidden) {
      player.pause();
    }
  };
  document.addEventListener('visibilitychange', pauseWhenHidden);

  onCleanup(() => {
    document.removeEventListener('visibilitychange', pauseWhenHidden);
    unsubscribe();
    player.dispose();
    void wakeLock.release();
  });

  return { state, player };
}
