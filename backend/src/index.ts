import { pathToFileURL } from 'node:url';

import { createApp } from './app.js';
import { env } from './config/env.js';
import { pool } from './db/pool.js';

export const app = createApp();

const isEntrypoint =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntrypoint) {
  const server = app.listen(env.PORT, () => {
    console.log(`[backend] API escuchando en http://localhost:${env.PORT}`);
  });

  const shutdown = (signal: string) => {
    console.log(`[backend] ${signal} recibido, cerrando...`);
    server.close(() => {
      void pool.end().finally(() => process.exit(0));
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
