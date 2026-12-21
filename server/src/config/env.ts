import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const result = z.object({
  DATABASE_URL: z.string().min(1),
  CARETAKER_INVITE_CODE: z.string().min(8).max(128).optional(),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  FRONTEND_ORIGIN: z.url({ protocol: /^https?$/ }).refine(value => new URL(value).origin === value).optional(),
}).safeParse(process.env);

if (!result.success) {
  console.error('Invalid environment variables:', result.error.issues.map(issue => issue.path.join('.')).join(', '));
  process.exit(1);
}

export const env = {
  ...result.data,
  FRONTEND_ORIGIN: result.data.FRONTEND_ORIGIN ?? (result.data.NODE_ENV === 'development' ? 'http://localhost:5173' : undefined),
};
