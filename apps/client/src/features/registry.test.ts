import { afterEach, describe, expect, it, vi } from 'vitest';

const mockStore = vi.hoisted(() => ({ availableFeatures: null as string[] | null }));

vi.mock('../store/books.ts', () => ({ store: mockStore }));

import { isFeatureEnabled } from './registry.ts';

afterEach(() => {
  mockStore.availableFeatures = null;
});

describe('isFeatureEnabled', () => {
  it('is unknown while the server list has not arrived', () => {
    expect(isFeatureEnabled('spritz')).toBeNull();
  });

  it('is on when the server lists the feature', () => {
    mockStore.availableFeatures = ['spritz'];

    expect(isFeatureEnabled('spritz')).toBe(true);
  });

  it('is off when the list is known and omits the feature', () => {
    mockStore.availableFeatures = [];

    expect(isFeatureEnabled('spritz')).toBe(false);
  });
});
