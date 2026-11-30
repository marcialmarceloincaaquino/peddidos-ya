import { createApp } from './app';
import { env } from './config/env';
import { pool } from './db/pool';

export const app = createApp();

export default app;
// Vercel (@vercel/node) espera el handler como export CommonJS.
module.exports = app;

if (!process.env.VERCEL) {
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
