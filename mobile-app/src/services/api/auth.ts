import type { LoginResult } from '@pedidos-ya/shared';

import { api } from '@/lib/api';

// El login rápido debe fallar en 8 s como máximo en vez de girar para siempre.
const LOGIN_TIMEOUT_MS = 8_000;

export function loginWithPassword(email: string, password: string): Promise<LoginResult> {
  return api.post<LoginResult>('/api/auth/login', { email, password }, LOGIN_TIMEOUT_MS);
}
