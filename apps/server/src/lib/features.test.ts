import { describe, expect, it } from 'vitest';
import { listEnabledFeatures } from './features.ts';

describe('listEnabledFeatures', () => {
  it('lists nothing when no feature variable is set', () => {
    expect(listEnabledFeatures({})).toEqual([]);
  });

  it('lists spritz when SPRITZ is exactly true', () => {
    expect(listEnabledFeatures({ SPRITZ: 'true' })).toEqual(['spritz']);
  });

  it.each(['false', '', '1', 'TRUE', 'yes'])('keeps spritz off for SPRITZ=%j', (value) => {
    expect(listEnabledFeatures({ SPRITZ: value })).toEqual([]);
  });
});
