import pg from 'pg';

import { env } from '../config/env.js';

const { Pool } = pg;

// Los proveedores gestionados (Supabase, Neon, etc.) exigen SSL. En local
// (localhost/127.0.0.1) normalmente no está disponible, así que se omite.
const isLocalDatabase =
  env.DATABASE_URL.includes('localhost') || env.DATABASE_URL.includes('127.0.0.1');

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  ...(isLocalDatabase ? {} : { ssl: { rejectUnauthorized: false } }),
});

pool.on('error', (error) => {
  console.error('[db] Error inesperado en el pool de PostgreSQL:', error);
});

export function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params: readonly unknown[] = [],
): Promise<pg.QueryResult<T>> {
  return pool.query<T>(text, params as unknown[]);
}
