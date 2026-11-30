import cors from 'cors';
import express from 'express';

import { env } from './config/env.js';
import { query } from './db/pool.js';
import { asyncHandler } from './http/async-handler.js';
import { errorHandler, notFoundHandler } from './http/errors.js';
import { authRouter } from './routes/auth.routes.js';
import { driversRouter } from './routes/drivers.routes.js';
import { ordersRouter } from './routes/orders.routes.js';
import { productsRouter } from './routes/products.routes.js';
import { storesRouter } from './routes/stores.routes.js';
import { usersRouter } from './routes/users.routes.js';

export function createApp(): express.Express {
  const app = express();

  app.use(
    cors({
      origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((v) => v.trim()),
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({ status: 'ok', message: 'API Pedidos Llallagua activa' });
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
