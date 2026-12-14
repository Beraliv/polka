import { createSignal } from 'solid-js';
import { readStoredSetting, writeStoredSetting } from '../../lib/stored-setting.ts';
import { DEFAULT_SPRITZ_WORDS_PER_MINUTE, SPRITZ_SPEED_PRESETS } from './word-timing.ts';

const ENABLED_KEY = 'polka:spritz-enabled';
const WORDS_PER_MINUTE_KEY = 'polka:spritz-words-per-minute';

// Off unless the stored value is exactly true.
export function parseStoredEnabled(value: unknown): boolean {
  return value === true;
}

// Only the presets are valid, so a stale or edited value can't give an unusable speed.
export function parseStoredWordsPerMinute(value: unknown): number {
  return typeof value === 'number' && (SPRITZ_SPEED_PRESETS as readonly number[]).includes(value)
    ? value
    : DEFAULT_SPRITZ_WORDS_PER_MINUTE;
}

const [enabledSignal, setEnabledSignal] = createSignal(
  parseStoredEnabled(readStoredSetting(ENABLED_KEY)),
);
const [wordsPerMinuteSignal, setWordsPerMinuteSignal] = createSignal(
  parseStoredWordsPerMinute(readStoredSetting(WORDS_PER_MINUTE_KEY)),
);

export const spritzEnabled = enabledSignal;
export const spritzWordsPerMinute = wordsPerMinuteSignal;

export function saveSpritzEnabled(enabled: boolean): void {
  writeStoredSetting(ENABLED_KEY, enabled);
  setEnabledSignal(enabled);
}

export function saveSpritzWordsPerMinute(wordsPerMinute: number): void {
  const validWordsPerMinute = parseStoredWordsPerMinute(wordsPerMinute);
  writeStoredSetting(WORDS_PER_MINUTE_KEY, validWordsPerMinute);
  setWordsPerMinuteSignal(validWordsPerMinute);
}
