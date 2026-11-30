import path from 'node:path';

import dotenv from 'dotenv';
import { z } from 'zod';

// En CommonJS compilado (`dist/config`) y en TS (`src/config`) la profundidad
// hasta la raíz del monorepo es la misma: config -> src|dist -> backend -> raíz.
const currentDir = __dirname;

// backend/src/config -> backend/src -> backend -> raíz del monorepo
const repoRoot = path.resolve(currentDir, '../../..');

// El DATABASE_URL vive en el .env raíz del monorepo. Se permite además un
// backend/.env para sobreescribir valores en desarrollo.
dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config({ path: path.join(repoRoot, 'backend', '.env'), override: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatoria'),
  CORS_ORIGIN: z.string().default('*'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('[backend] Configuración inválida:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
