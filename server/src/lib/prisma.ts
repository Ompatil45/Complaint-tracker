import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';

export const prisma = new PrismaClient({ datasourceUrl: env.DATABASE_URL });

export async function connectDatabase() {
  await prisma.$connect();
  await prisma.$runCommandRaw({ ping: 1 });
}
