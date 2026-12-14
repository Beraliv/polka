import { lazy } from 'solid-js';
import type { FeatureId } from '@polka/shared';
import { store } from '../store/books.ts';
import type { FeatureDefinition } from './types.ts';

// Each optional feature is registered here once. Its components are loaded with
// lazy() by the feature's own module, so its code is fetched only when the
// feature is on and rendered.
export const FEATURES: FeatureDefinition[] = [
  {
    id: 'spritz',
    settingsPage: {
      id: 'reading',
      labelKey: 'settings.readingLabel',
      component: lazy(() =>
        import('./spritz/ReadingSettings.tsx').then((module) => ({
          default: module.ReadingSettings,
        })),
      ),
    },
    readerAction: {
      component: lazy(() =>
        import('./spritz/SpritzReaderAction.tsx').then((module) => ({
          default: module.SpritzReaderAction,
        })),
      ),
    },
  },
];

/**
 * Whether the server has a feature switched on. Null while the server's list is
 * unknown, so an affordance is not offered before the server has answered.
 */
export function isFeatureEnabled(featureId: FeatureId): boolean | null {
  const features = store.availableFeatures;
  return features === null ? null : features.includes(featureId);
}
