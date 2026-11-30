import { query } from '../db/pool.js';
import type { ApiUser } from '@pedidos-ya/shared';

interface UserRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: ApiUser['role'];
}

/**
 * Autenticación simple de desarrollo: valida el hash bcrypt/pgcrypto
 * directamente en PostgreSQL y devuelve el usuario con su rol.
 */
export async function authenticate(email: string, password: string): Promise<ApiUser | null> {
  const result = await query<UserRow>(
    `select id, full_name, email, phone, role
       from users
      where lower(email) = lower($1)
        and password_hash = crypt($2, password_hash)`,
    [email, password],
  );

  return result.rows[0] ?? null;
}
