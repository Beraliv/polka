import { FEATURE_IDS, type FeatureId } from '@polka/shared';

// A feature is on only when its variable is exactly `true`. Anything else
// (`false`, empty, `1`) stays off, so a typo can't switch a feature on by accident.
export function listEnabledFeatures(environment: NodeJS.ProcessEnv = process.env): FeatureId[] {
  return FEATURE_IDS.filter((id) => environment[id.toUpperCase()] === 'true');
}
