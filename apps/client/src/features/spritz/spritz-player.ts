import { sentenceStartAtOrBefore } from './spritz-text.ts';
import { delayForWord } from './word-timing.ts';

export type SpritzTimers = {
  setTimeout: (callback: () => void, delayMilliseconds: number) => unknown;
  clearTimeout: (handle: unknown) => void;
  now: () => number;
};

export type SpritzState = {
  wordIndex: number;
  isPlaying: boolean;
  wordsPerMinute: number;
  hasReachedEnd: boolean;
};

export type SpritzPlayerOptions = {
  words: string[];
  sentenceStarts: number[];
  paragraphEnds: number[];
  wordsPerMinute: number;
  startWordIndex?: number;
  timers?: SpritzTimers;
};

// If a word is this late (a throttled tab, a busy main thread), the schedule restarts
// from now rather than flashing through words to catch up.
const MAX_LAG_MILLISECONDS = 250;

const browserTimers: SpritzTimers = {
  setTimeout: (callback, delayMilliseconds) => globalThis.setTimeout(callback, delayMilliseconds),
  clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
  now: () => performance.now(),
};

// Reading one word at a time. Words are shown for a time that depends on the word,
// so the schedule chains each word's end onto the last one and stays accurate.
export class SpritzPlayer {
  readonly #words: string[];
  readonly #sentenceStarts: number[];
  readonly #sentenceStartSet: Set<number>;
  readonly #paragraphEndSet: Set<number>;
  readonly #timers: SpritzTimers;
  readonly #listeners = new Set<() => void>();
  #wordIndex: number;
  #isPlaying = false;
  #wordsPerMinute: number;
  #timerHandle: unknown = null;
  // When the word on screen should be replaced.
  #wordEndsAt: number | null = null;

  constructor({
    words,
    sentenceStarts,
    paragraphEnds,
    wordsPerMinute,
    startWordIndex = 0,
    timers = browserTimers,
  }: SpritzPlayerOptions) {
    this.#words = words;
    this.#sentenceStarts = sentenceStarts;
    this.#sentenceStartSet = new Set(sentenceStarts);
    this.#paragraphEndSet = new Set(paragraphEnds);
    this.#wordsPerMinute = wordsPerMinute;
    this.#timers = timers;
    this.#wordIndex = Math.min(Math.max(startWordIndex, 0), this.#lastWordIndex);
  }

  get #lastWordIndex(): number {
    return Math.max(this.#words.length - 1, 0);
  }

  get #hasReachedEnd(): boolean {
    return this.#words.length === 0 || this.#wordIndex === this.#lastWordIndex;
  }

  getSnapshot(): SpritzState {
    return {
      wordIndex: this.#wordIndex,
      isPlaying: this.#isPlaying,
      wordsPerMinute: this.#wordsPerMinute,
      hasReachedEnd: this.#hasReachedEnd,
    };
  }

  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  play(): void {
    // The book is finished: Play does nothing.
    if (this.#isPlaying || this.#hasReachedEnd) {
      return;
    }
    this.#isPlaying = true;
    this.#wordEndsAt = null;
    this.#showCurrentWord();
    this.#notify();
  }

  pause(): void {
    if (!this.#isPlaying) {
      return;
    }
    this.#stopTimer();
    this.#isPlaying = false;
    this.#wordEndsAt = null;
    this.#notify();
  }

  toggle(): void {
    if (this.#isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  nextSentence(): void {
    const nextStart = this.#sentenceStarts.find((start) => start > this.#wordIndex);
    this.#jumpTo(nextStart ?? this.#lastWordIndex);
  }

  // Restarts the current sentence when the reader is a few words into it, so one tap
  // goes back to the start of what they were reading.
  previousSentence(): void {
    const currentStart = sentenceStartAtOrBefore({
      sentenceStarts: this.#sentenceStarts,
      wordIndex: this.#wordIndex,
    });
    if (this.#wordIndex - currentStart > 2) {
      this.#jumpTo(currentStart);
      return;
    }
    this.#jumpTo(
      sentenceStartAtOrBefore({
        sentenceStarts: this.#sentenceStarts,
        wordIndex: Math.max(currentStart - 1, 0),
      }),
    );
  }

  seekToWord(wordIndex: number): void {
    this.#jumpTo(Math.min(Math.max(wordIndex, 0), this.#lastWordIndex));
  }

  // Applies from the next word: the word on screen keeps its time.
  setWordsPerMinute(wordsPerMinute: number): void {
    this.#wordsPerMinute = wordsPerMinute;
    this.#notify();
  }

  dispose(): void {
    this.#stopTimer();
    this.#isPlaying = false;
    this.#listeners.clear();
  }

  #jumpTo(wordIndex: number): void {
    if (wordIndex === this.#wordIndex) {
      return;
    }
    this.#wordIndex = wordIndex;
    this.#wordEndsAt = null;
    this.#stopTimer();
    if (this.#isPlaying) {
      this.#showCurrentWord();
    }
    this.#notify();
  }

  #showCurrentWord(): void {
    this.#stopTimer();
    const now = this.#timers.now();
    // A late word restarts the schedule rather than chasing the one before it.
    const shownAt =
      this.#wordEndsAt === null || now - this.#wordEndsAt > MAX_LAG_MILLISECONDS
        ? now
        : this.#wordEndsAt;
    const delay = this.#delayForCurrentWord();
    this.#wordEndsAt = shownAt + delay;
    this.#timerHandle = this.#timers.setTimeout(
      () => this.#onWordElapsed(),
      Math.max(0, this.#wordEndsAt - now),
    );
  }

  #onWordElapsed(): void {
    this.#timerHandle = null;
    // The last word has had its full time, so the book is finished and playback stops.
    if (this.#hasReachedEnd) {
      this.#isPlaying = false;
      this.#wordEndsAt = null;
      this.#notify();
      return;
    }
    this.#wordIndex += 1;
    this.#showCurrentWord();
    this.#notify();
  }

  #delayForCurrentWord(): number {
    return delayForWord({
      word: this.#words[this.#wordIndex] ?? '',
      wordsPerMinute: this.#wordsPerMinute,
      endsSentence: this.#sentenceStartSet.has(this.#wordIndex + 1),
      endsParagraph: this.#paragraphEndSet.has(this.#wordIndex),
    });
  }

  #stopTimer(): void {
    if (this.#timerHandle !== null) {
      this.#timers.clearTimeout(this.#timerHandle);
      this.#timerHandle = null;
    }
  }

  #notify(): void {
    for (const listener of this.#listeners) {
      listener();
    }
  }
}
