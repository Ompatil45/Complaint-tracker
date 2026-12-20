import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { createApp } from './app.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const result = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  FRONTEND_ORIGIN: z.url({ protocol: /^https?$/ }).refine(value => new URL(value).origin === value).optional(),
}).safeParse(process.env);

if (!result.success) {
  console.error('Invalid environment variables:', result.error.issues.map(issue => issue.path.join('.')).join(', '));
  process.exit(1);
}

const env = result.data;
const prisma = new PrismaClient();
const frontendOrigin = env.FRONTEND_ORIGIN ?? (env.NODE_ENV === 'development' ? 'http://localhost:5173' : undefined);

async function start() {
  try {
    await prisma.$connect();
    await prisma.$runCommandRaw({ ping: 1 });

    const app = createApp(frontendOrigin);
    const server = app.listen(env.PORT, () => {
      console.log(`Server listening on port ${env.PORT}`);
    });

    server.once('error', async () => {
      console.error('Failed to start HTTP server.');
      await prisma.$disconnect();
      process.exitCode = 1;
    });

    function shutdown() {
      server.close(async error => {
        await prisma.$disconnect();
        if (error) process.exitCode = 1;
      });
    }

    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  } catch {
    console.error('Server startup failed. Check the database connection.');
    await prisma.$disconnect();
    process.exitCode = 1;
  }
}

void start();
