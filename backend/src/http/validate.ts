import type { z } from 'zod';

import { badRequest } from './errors.js';

export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw badRequest('Datos inválidos.', result.error.flatten().fieldErrors);
  }
  return result.data;
}

export function parseQuery<T>(schema: z.ZodType<T>, query: unknown): T {
  const result = schema.safeParse(query);
  if (!result.success) {
    throw badRequest('Parámetros inválidos.', result.error.flatten().fieldErrors);
  }
  return result.data;
}
