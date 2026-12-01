import cors from 'cors';
import express from 'express';

import { env } from './config/env';
import { query } from './db/pool';
import { asyncHandler } from './http/async-handler';
import { errorHandler, notFoundHandler } from './http/errors';
import { authRouter } from './routes/auth.routes';
import { driversRouter } from './routes/drivers.routes';
import { ordersRouter } from './routes/orders.routes';
import { productsRouter } from './routes/products.routes';
import { storesRouter } from './routes/stores.routes';
import { usersRouter } from './routes/users.routes';

export function createApp(): express.Express {
  const app = express();

  app.use(
    cors({
      // En producción el API debe aceptar la app móvil y el panel web, que
      // pueden vivir en dominios distintos (o en un build nativo sin origen).
      origin: env.CORS_ORIGIN === '*' ? '*' : env.CORS_ORIGIN.split(',').map((v) => v.trim()),
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({ ok: true, message: 'API Llallagua activa' });
  });

  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      await query('select 1');
      res.json({ status: 'ok' });
    }),
  );

  app.use('/api/auth', authRouter);
  app.use('/api/stores', storesRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/drivers', driversRouter);
  app.use('/api/users', usersRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

// Instancia única usada por el servidor local (`src/index.ts`) y por el
// handler serverless de Vercel (`api/index.js`, generado con esbuild).
export const app = createApp();

export default app;
