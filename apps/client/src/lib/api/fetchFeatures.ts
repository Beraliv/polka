import { z } from 'zod';
import { isFeatureId, type FeatureId } from '@polka/shared';
import { apiUrl } from './apiUrl.ts';

const featuresResponseSchema = z.object({
  features: z.array(z.string()),
});

// Returns null when the server can't be asked, so "unknown" stays apart from
// "none switched on". Unrecognised ids are dropped, as a newer server may list
// features this client doesn't know.
export async function fetchFeatures(): Promise<FeatureId[] | null> {
  try {
    const res = await fetch(apiUrl('/api/features'));
    if (!res.ok) {
      return null;
    }
    const { features } = featuresResponseSchema.parse(await res.json());
    return features.filter(isFeatureId);
  } catch {
    return null;
  }
}
