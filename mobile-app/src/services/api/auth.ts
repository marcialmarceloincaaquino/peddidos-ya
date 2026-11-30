import type { LoginResult } from '@pedidos-ya/shared';

import { api } from '@/lib/api';

export function loginWithPassword(email: string, password: string): Promise<LoginResult> {
  return api.post<LoginResult>('/api/auth/login', { email, password });
}
