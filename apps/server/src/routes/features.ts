import type { FastifyInstance } from 'fastify';
import type { FeaturesResponse } from '@polka/shared';
import { listEnabledFeatures } from '../lib/features.ts';

export async function featuresRoutes(app: FastifyInstance) {
  app.get('/', async (): Promise<FeaturesResponse> => ({
    features: listEnabledFeatures(),
  }));
}
