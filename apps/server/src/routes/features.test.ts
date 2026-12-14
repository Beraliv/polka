import { afterEach, describe, expect, it, vi } from 'vitest';
import Fastify from 'fastify';

async function listFeaturesWith(spritz: string | undefined) {
  vi.resetModules();
  vi.stubEnv('SPRITZ', spritz ?? '');
  const { featuresRoutes } = await import('./features.ts');
  const app = Fastify();
  await app.register(featuresRoutes, { prefix: '/api/features' });
  const response = await app.inject({ method: 'GET', url: '/api/features' });
  return response.json<{ features: string[] }>().features;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('GET /api/features', () => {
  it('lists no features by default', async () => {
    expect(await listFeaturesWith(undefined)).toEqual([]);
  });

  it('lists spritz when SPRITZ=true', async () => {
    expect(await listFeaturesWith('true')).toEqual(['spritz']);
  });
});
