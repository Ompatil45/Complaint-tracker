import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import request from 'supertest';
import argon2 from 'argon2';
import { app, caretakerEmail, caretakerInviteCode, login, origin, password, prisma, register, resident, signIn } from './setup.js';

it('registers residents, normalizes email and stores Argon2id hashes', async () => {
  const agent = request.agent(app);
  const input = resident(' Alice@Example.Test ');
  expect((await register(agent, { ...input, role: 'CARETAKER' })).status).toBe(422);
  expect((await register(agent, { ...input, password: 'short' })).status).toBe(422);
  const response = await register(agent, input);
  expect(response.status).toBe(201);
  expect(response.body.data).toMatchObject({ email: 'alice@example.test', role: 'RESIDENT', roomNumber: 'A-012' });
  expect(response.body.data).not.toHaveProperty('passwordHash');
  expect(response.body.data).not.toHaveProperty('password');
  expect((await register(agent, resident('ALICE@example.test'))).status).toBe(409);
  const user = await prisma.user.findUniqueOrThrow({ where: { email: 'alice@example.test' } });
  expect(user.passwordHash).toMatch(/^\$argon2id\$/);
  expect(await argon2.verify(user.passwordHash, password)).toBe(true);
});

it('requires the private invitation code for caretaker registration and verifies the selected login role', async () => {
  const agent = request.agent(app);
  const input = { name: 'Invited Caretaker', email: 'invited@example.test', password, role: 'CARETAKER' };
  expect((await register(agent, input)).status).toBe(422);
  expect((await register(agent, { ...input, inviteCode: 'wrong-code' })).status).toBe(403);
  const registration = await register(agent, { ...input, inviteCode: caretakerInviteCode });
  expect(registration.status).toBe(201);
  expect(registration.body.data).toMatchObject({ role: 'CARETAKER', roomNumber: null });
  expect(registration.body.data).not.toHaveProperty('inviteCode');
  const selectedRole = (role: string) => agent.post('/api/auth/login').set('Origin', origin).send({ email: input.email, password, role });
  expect((await selectedRole('RESIDENT')).status).toBe(401);
  expect((await selectedRole('CARETAKER')).body.data.user.role).toBe('CARETAKER');
});

it('rejects bad credentials and origins, and restores a valid cookie session', async () => {
  const agent = request.agent(app);
  expect((await register(agent, resident('login@example.test'))).status).toBe(201);
  const invalid = await login(agent, 'login@example.test', 'wrong-password');
  const absent = await login(agent, 'absent@example.test', 'wrong-password');
  expect([invalid.status, absent.status]).toEqual([401, 401]);
  expect(invalid.body.error.message).toBe(absent.body.error.message);
  expect((await request(app).post('/api/auth/login').send({ email: 'login@example.test', password })).status).toBe(403);
  expect((await request(app).get('/api/auth/me')).status).toBe(401);
  expect((await request(app).get('/api/auth/me').set('Cookie', 'complaint_session=bad')).status).toBe(401);

  const response = await login(agent, 'login@example.test');
  expect(response.status).toBe(200);
  const cookie = response.headers['set-cookie'][0];
  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/SameSite=Lax/i);
  expect(cookie).toMatch(/Max-Age=604800/i);
  expect(response.body.data.user).not.toHaveProperty('passwordHash');
  expect(response.body.data).not.toHaveProperty('token');
  const rawToken = cookie.split(';')[0].split('=')[1];
  const session = await prisma.session.findFirstOrThrow({ where: { userId: response.body.data.user.id } });
  expect(session.tokenHash).toBe(createHash('sha256').update(rawToken).digest('hex'));
  expect(session.tokenHash).not.toBe(rawToken);
  expect(session.expiresAt.getTime()).toBeGreaterThan(Date.now());
  const me = await agent.get('/api/auth/me');
  expect(me.status).toBe(200);
  expect(me.body.data.user).toEqual(response.body.data.user);
  expect(me.body.data.csrfToken).toBe(response.body.data.csrfToken);
});

it('rejects expired sessions and revokes the current session on CSRF-protected logout', async () => {
  const { agent, user, token } = await signIn('logout@example.test', 'A-013');
  const caretaker = await signIn(caretakerEmail);
  expect(caretaker.user.role).toBe('CARETAKER');
  const logout = (csrfToken?: string, requestOrigin = origin) => {
    const req = agent.post('/api/auth/logout').set('Origin', requestOrigin).send({});
    return csrfToken ? req.set('X-CSRF-Token', csrfToken) : req;
  };
  expect((await logout()).status).toBe(403);
  expect((await logout(caretaker.token)).status).toBe(403);
  expect((await logout(token, 'http://other.example')).status).toBe(403);
  expect((await agent.get('/api/auth/me')).status).toBe(200);
  const response = await logout(token);
  expect(response.status).toBe(204);
  expect(response.headers['set-cookie'][0]).toMatch(/complaint_session=;/);
  expect((await agent.get('/api/auth/me')).status).toBe(401);
  expect(await prisma.session.count({ where: { userId: user.id } })).toBe(0);

  const again = await login(agent, 'logout@example.test');
  expect(again.status).toBe(200);
  await prisma.session.updateMany({ where: { userId: user.id }, data: { expiresAt: new Date(0) } });
  expect((await agent.get('/api/auth/me')).status).toBe(401);
});

it('returns a standardized 429 when public authentication attempts exceed the limit', async () => {
  let response;
  for (let attempt = 0; attempt < 21; attempt++) {
    response = await request(app).post('/api/auth/login').set('Origin', origin).send({});
    if (response.status === 429) break;
    expect(response.status).toBe(422);
  }
  expect(response?.status).toBe(429);
  expect(response?.body.error).toMatchObject({ code: 'RATE_LIMIT', requestId: expect.any(String) });
});
