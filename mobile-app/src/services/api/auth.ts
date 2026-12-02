import type {
  ApiRegisterInput,
  LoginResult,
  RegisterResult,
} from '@pedidos-ya/shared';

import { api } from '@/lib/api';

// El login debe fallar en 8 s como máximo en vez de girar para siempre.
const AUTH_TIMEOUT_MS = 8_000;

export function loginWithPassword(email: string, password: string): Promise<LoginResult> {
  return api.post<LoginResult>('/api/auth/login', { email, password }, AUTH_TIMEOUT_MS);
}

export function registerCustomer(input: ApiRegisterInput): Promise<RegisterResult> {
  return api.post<RegisterResult>('/api/auth/register', input, AUTH_TIMEOUT_MS);
}
