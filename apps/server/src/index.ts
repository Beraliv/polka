import Fastify from 'fastify';
import type { FastifyInstance } from 'fastify';
import type { Server as HttpsServer } from 'https';
import cors from '@fastify/cors';
import staticFiles from '@fastify/static';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';
import { smbRoutes } from './routes/smb.ts';
import { progressRoutes } from './routes/progress.ts';
import { versionRoutes } from './routes/version.ts';
import { chatRoutes } from './routes/chat.ts';
import { explainRoutes } from './routes/explain.ts';
import { aiProvidersRoutes } from './routes/ai-providers.ts';
import { featuresRoutes } from './routes/features.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));

// @marsaud/smb2 uses ntlm which can throw synchronously in callbacks outside
// the route try/catch. Log and continue rather than crashing the server.
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception (SMB/NTLM):', err.message);
});

const tlsKeyFile = process.env.TLS_KEY_FILE;
const tlsCertFile = process.env.TLS_CERT_FILE;
const tlsOptions =
  tlsKeyFile && tlsCertFile
    ? { key: readFileSync(tlsKeyFile), cert: readFileSync(tlsCertFile) }
    : undefined;

const app = (
  tlsOptions
    ? Fastify<HttpsServer>({ logger: { level: 'info' }, https: tlsOptions })
    : Fastify({ logger: { level: 'info' } })
) as FastifyInstance;

const allowedOrigins = process.env.ALLOWED_ORIGIN
  ? process.env.ALLOWED_ORIGIN.split(',').map((origin) => origin.trim())
  : [];

await app.register(cors, {
  origin: allowedOrigins.length > 0 ? allowedOrigins : false,
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
  optionsSuccessStatus: 204,
});

// Serve client build in production
const clientBuildPath = join(__dirname, '../../client/dist');
await app.register(staticFiles, {
  root: clientBuildPath,
  wildcard: false,
});

await app.register(smbRoutes, { prefix: '/api/smb' });
await app.register(progressRoutes, { prefix: '/api/progress' });
await app.register(versionRoutes, { prefix: '/api/version' });
await app.register(chatRoutes, { prefix: '/api/chat' });
await app.register(explainRoutes, { prefix: '/api/explain' });
await app.register(aiProvidersRoutes, { prefix: '/api/ai-providers' });
await app.register(featuresRoutes, { prefix: '/api/features' });

// SPA fallback — serve index.html for unknown routes in production
app.setNotFoundHandler(async (_req, reply) => {
  return reply.sendFile('index.html');
});

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '0.0.0.0';

await app.listen({ port, host });
const scheme = tlsOptions ? 'https' : 'http';
console.log(`Server listening on ${scheme}://${host}:${port}`);
