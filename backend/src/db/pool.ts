import pg from 'pg';

import { env } from '../config/env';

const { Pool } = pg;

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

// Los proveedores gestionados (Supabase, Neon, etc.) exigen SSL. En local
// (localhost/127.0.0.1/::1) normalmente no está disponible, así que se omite.
export function isLocalDatabase(databaseUrl: string): boolean {
  let hostname: string;
  try {
    hostname = new URL(databaseUrl).hostname.replace(/^\[|\]$/g, '');
  } catch {
    // URLs atípicas (sin esquema): se cae a una comprobación por texto.
    return databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
  }

  return LOCAL_HOSTNAMES.has(hostname) || hostname.endsWith('.localhost');
}

const useSsl = env.NODE_ENV === 'production' || !isLocalDatabase(env.DATABASE_URL);

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  // Fuerza UTC en la sesión: `now()`, `timestamptz` y cualquier columna
  // `timestamp` se leen/escriben como UTC, sin depender del TZ del servidor.
  options: '-c timezone=UTC',
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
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
