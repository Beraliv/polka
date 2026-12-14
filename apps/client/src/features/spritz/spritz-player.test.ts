import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SpritzPlayer, type SpritzTimers } from './spritz-player.ts';

// A fake clock: timers fire only when the test advances time.
function createFakeTimers() {
  let now = 0;
  let nextHandle = 1;
  const pending = new Map<number, { at: number; callback: () => void }>();
  const timers: SpritzTimers = {
    setTimeout: (callback, delayMilliseconds) => {
      const handle = nextHandle++;
      pending.set(handle, { at: now + delayMilliseconds, callback });
      return handle;
    },
    clearTimeout: (handle) => {
      pending.delete(handle as number);
    },
    now: () => now,
  };
  function advanceBy(milliseconds: number) {
    const end = now + milliseconds;
    for (;;) {
      const due = [...pending.entries()]
        .filter(([, timer]) => timer.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) {
        break;
      }
      now = due[1].at;
      pending.delete(due[0]);
      due[1].callback();
    }
    now = end;
  }
  return { timers, advanceBy, pendingCount: () => pending.size };
}

// Three sentences: "One two." / "Three four five." / "Six."
const words = ['One', 'two.', 'Three', 'four', 'five.', 'Six.'];
const sentenceStarts = [0, 2, 5];
const paragraphEnds = [5];

let fake: ReturnType<typeof createFakeTimers>;

function createPlayer(options: { startWordIndex?: number; wordsPerMinute?: number } = {}) {
  return new SpritzPlayer({
    words,
    sentenceStarts,
    paragraphEnds,
    wordsPerMinute: options.wordsPerMinute ?? 600,
    startWordIndex: options.startWordIndex,
    timers: fake.timers,
  });
}

beforeEach(() => {
  fake = createFakeTimers();
});

afterEach(() => {
  fake.advanceBy(0);
});

describe('SpritzPlayer playback', () => {
  it('starts paused on the start word', () => {
    const player = createPlayer({ startWordIndex: 2 });

    expect(player.getSnapshot()).toMatchObject({ wordIndex: 2, isPlaying: false });
  });

  it('advances one word per word delay while playing', () => {
    const player = createPlayer();
    player.play();
    fake.advanceBy(100);
    expect(player.getSnapshot().wordIndex).toBe(1);
    // "two." ends a sentence, so it stays up for twice the base delay.
    fake.advanceBy(100);
    expect(player.getSnapshot().wordIndex).toBe(1);
    fake.advanceBy(100);
    expect(player.getSnapshot().wordIndex).toBe(2);
  });

  it('keeps the word on screen when paused', () => {
    const player = createPlayer();
    player.play();
    fake.advanceBy(100);
    player.pause();
    fake.advanceBy(10_000);

    expect(player.getSnapshot()).toMatchObject({ wordIndex: 1, isPlaying: false });
    expect(fake.pendingCount()).toBe(0);
  });

  it('stops on the last word and does nothing when played again', () => {
    const player = createPlayer({ startWordIndex: words.length - 1 });

    player.play();
    expect(player.getSnapshot()).toMatchObject({ isPlaying: false, hasReachedEnd: true });
    player.play();
    expect(player.getSnapshot().isPlaying).toBe(false);
  });

  it('stops at the end after the last word has had its time', () => {
    const player = createPlayer({ startWordIndex: words.length - 2 });
    player.play();
    fake.advanceBy(10_000);

    expect(player.getSnapshot()).toMatchObject({
      wordIndex: words.length - 1,
      isPlaying: false,
      hasReachedEnd: true,
    });
  });

  it('applies a speed change from the next word, without restarting', () => {
    const player = createPlayer({ wordsPerMinute: 600 });
    player.play();
    fake.advanceBy(50);
    player.setWordsPerMinute(300);
    fake.advanceBy(50);

    expect(player.getSnapshot().wordIndex).toBe(1);
  });
});

describe('SpritzPlayer sentence jumps', () => {
  it('moves to the next sentence and keeps the paused state', () => {
    const player = createPlayer();
    player.nextSentence();

    expect(player.getSnapshot()).toMatchObject({ wordIndex: 2, isPlaying: false });
  });

  it('goes to the last word from the last sentence', () => {
    const player = createPlayer({ startWordIndex: 5 });
    player.nextSentence();

    expect(player.getSnapshot().wordIndex).toBe(5);
  });

  it('restarts the sentence when more than two words in', () => {
    // Sentences: "A b c d." (0-4) and "E f g h i." (5-9). Word 8 is three words into the second.
    const player = new SpritzPlayer({
      words: ['A', 'b', 'c', 'd.', 'x', 'E', 'f', 'g', 'h', 'i.'],
      sentenceStarts: [0, 5],
      paragraphEnds: [9],
      wordsPerMinute: 600,
      startWordIndex: 8,
      timers: fake.timers,
    });
    player.previousSentence();

    expect(player.getSnapshot().wordIndex).toBe(5);
  });

  it('goes to the previous sentence start when near the start of a sentence', () => {
    const player = createPlayer({ startWordIndex: 3 });
    player.previousSentence();

    expect(player.getSnapshot().wordIndex).toBe(0);
  });

  it('keeps playing after a jump', () => {
    const player = createPlayer();
    player.play();
    player.nextSentence();

    expect(player.getSnapshot()).toMatchObject({ wordIndex: 2, isPlaying: true });
  });
});

describe('SpritzPlayer lifecycle', () => {
  it('notifies subscribers and stops notifying after unsubscribe', () => {
    const player = createPlayer();
    let calls = 0;
    const unsubscribe = player.subscribe(() => {
      calls += 1;
    });
    player.nextSentence();
    unsubscribe();
    player.nextSentence();

    expect(calls).toBe(1);
  });

  it('clears its timer on dispose', () => {
    const player = createPlayer();
    player.play();
    player.dispose();

    expect(fake.pendingCount()).toBe(0);
    expect(player.getSnapshot().isPlaying).toBe(false);
  });
});
