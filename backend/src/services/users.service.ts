import type { ApiUser } from '@pedidos-ya/shared';

import { query } from '../db/pool.js';

export async function findUserById(userId: string): Promise<ApiUser | null> {
  const result = await query<ApiUser>(
    `select id, full_name, email, phone, role from users where id = $1`,
    [userId],
  );

  return result.rows[0] ?? null;
}
