import dotenv from 'dotenv';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, expect, vi } from 'vitest';
import request from 'supertest';
import { hashPassword } from '../../src/lib/password.js';

// Hosted databases can take longer than Vitest's default five-second test timeout.
vi.setConfig({ testTimeout: 30_000 });

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
const connection = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
if (!connection) throw new Error('Set TEST_DATABASE_URL or DATABASE_URL for integration tests.');

const database = new URL(connection);
database.pathname = '/ct_test_' + randomUUID().replaceAll('-', '').slice(0, 24);
process.env.DATABASE_URL = database.toString();
process.env.NODE_ENV = 'test';
export const origin = 'http://localhost:5173';
process.env.FRONTEND_ORIGIN = origin;
export const caretakerInviteCode = 'test-caretaker-invitation';
process.env.CARETAKER_INVITE_CODE = caretakerInviteCode;

// Import the singleton only after selecting a fresh, isolated database.
const { createApp } = await import('../../src/app.js');
export const { prisma } = await import('../../src/lib/prisma.js');
export const app = createApp(origin);
export const password = 'fictional-test-password';
export const caretakerEmail = 'caretaker@example.test';

beforeAll(async () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('../../../node_modules/prisma/build/index.js', import.meta.url)), 'db', 'push', '--skip-generate'], {
    cwd: fileURLToPath(new URL('../../', import.meta.url)), env: process.env, stdio: 'inherit',
  });
  await prisma.user.create({ data: { name: 'Test Caretaker', email: caretakerEmail, passwordHash: await hashPassword(password), role: 'CARETAKER' } });
}, 60000);

afterAll(async () => { await prisma.$disconnect(); });

type Agent = ReturnType<typeof request.agent>;

export const resident = (email: string, roomNumber = 'A-012') => ({ name: 'Test Resident', email, password, roomNumber });
export const register = (agent: Agent, data: object) => agent.post('/api/auth/register').set('Origin', origin).send(data);
export const login = (agent: Agent, email: string, secret = password) => agent.post('/api/auth/login').set('Origin', origin).send({ email, password: secret });
export const complaint = { title: 'Leaking bathroom tap', description: 'The bathroom tap keeps leaking.', category: 'PLUMBING', location: 'Bathroom' };
export const submit = (agent: Agent, token: string, data: object = complaint) => agent.post('/api/complaints').set('Origin', origin).set('X-CSRF-Token', token).send(data);
export const change = (agent: Agent, token: string, id: string, action: 'priority' | 'status', data: object) => agent.patch('/api/complaints/' + id + '/' + action).set('Origin', origin).set('X-CSRF-Token', token).send(data);

export async function signIn(email: string, roomNumber?: string) {
  const agent = request.agent(app);
  if (roomNumber !== undefined) expect((await register(agent, resident(email, roomNumber))).status).toBe(201);
  const response = await login(agent, email);
  expect(response.status).toBe(200);
  return { agent, user: response.body.data.user, token: response.body.data.csrfToken as string };
}
