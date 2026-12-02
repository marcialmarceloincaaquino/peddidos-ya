import type { ApiRegisterInput, ApiUser } from '@pedidos-ya/shared';

import { conflict } from '../http/errors';
import { query } from '../db/pool';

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

/**
 * Registro de clientes (y repartidores) desde la app móvil.
 * El hash se genera en PostgreSQL con pgcrypto, igual que en el seed.
 */
export async function registerUser(input: ApiRegisterInput): Promise<ApiUser> {
  const email = input.email.trim();
  const fullName = input.full_name.trim();

  const existing = await query('select 1 from users where lower(email) = lower($1) limit 1', [
    email,
  ]);
  if ((existing.rowCount ?? 0) > 0) {
    throw conflict('Ya existe una cuenta con ese correo.');
  }

  const result = await query<UserRow>(
    `insert into users (full_name, email, phone, password_hash, role)
     values ($1, $2, $3, crypt($4, gen_salt('bf')), $5)
     returning id, full_name, email, phone, role`,
    [fullName, email, input.phone?.trim() || null, input.password, input.role ?? 'cliente'],
  );

  const created = result.rows[0];
  if (!created) throw new Error('No se pudo crear la cuenta.');

  return created;
}
