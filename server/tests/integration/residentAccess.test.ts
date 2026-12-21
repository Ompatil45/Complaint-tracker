import { expect, it } from 'vitest';
import request from 'supertest';
import { app, caretakerEmail, change, complaint, origin, prisma, signIn, submit } from './setup.js';

it('requires a valid session on every complaint endpoint', async () => {
  const id = '0123456789abcdef01234567';
  const client = request(app);
  const responses = await Promise.all([
    client.get('/api/complaints'), client.get('/api/complaints/summary'), client.get('/api/complaints/community'), client.get('/api/complaints/' + id),
    client.post('/api/complaints').send(complaint),
    client.patch('/api/complaints/' + id + '/priority').send({ priority: 'HIGH', expectedVersion: 0 }),
    client.patch('/api/complaints/' + id + '/status').send({ status: 'IN_PROGRESS', expectedVersion: 0 }),
  ]);
  expect(responses.map(response => response.status)).toEqual([401, 401, 401, 401, 401, 401, 401]);
});

it('creates complaints atomically and prevents residents accessing or modifying other records', async () => {
  const alice = await signIn('alice@example.test', 'A-012');
  const bob = await signIn('bob@example.test', 'B-204');
  const caretaker = await signIn(caretakerEmail);

  expect((await submit(alice.agent, '')).status).toBe(403);
  expect((await submit(alice.agent, bob.token)).status).toBe(403);
  expect((await alice.agent.post('/api/complaints').set('Origin', 'http://other.example').set('X-CSRF-Token', alice.token).send(complaint)).status).toBe(403);
  expect((await alice.agent.post('/api/complaints').set('Origin', origin).set('X-CSRF-Token', alice.token).set('Content-Type', 'text/plain').send('invalid')).status).toBe(415);
  expect((await submit(caretaker.agent, caretaker.token)).status).toBe(403);
  expect((await submit(alice.agent, alice.token, { ...complaint, residentId: bob.user.id, status: 'RESOLVED' })).status).toBe(422);
  expect((await submit(alice.agent, alice.token, { ...complaint, history: [] })).status).toBe(422);

  // An invalid nested actor forces the creation transaction to fail.
  await expect(prisma.complaint.create({ data: { ...complaint, category: 'PLUMBING', residentId: alice.user.id, roomNumberSnapshot: 'A-012', history: { create: { actorId: 'invalid-id', toStatus: 'OPEN' } } } })).rejects.toThrow();
  expect(await prisma.complaint.count()).toBe(0);
  expect(await prisma.statusHistory.count()).toBe(0);

  const created = await submit(alice.agent, alice.token);
  expect(created.status).toBe(201);
  const id = created.body.data.id;
  expect(created.body.data).toMatchObject({ residentId: alice.user.id, roomNumberSnapshot: 'A-012', status: 'OPEN', priority: 'MEDIUM', version: 0 });
  expect(created.body.data.history).toHaveLength(1);
  expect(created.body.data.history[0]).toMatchObject({ toStatus: 'OPEN', actorId: alice.user.id, note: 'Complaint submitted.' });
  const second = await submit(bob.agent, bob.token, { ...complaint, title: 'Broken fan', category: 'ELECTRICAL', communitySummary: 'A ceiling fan needs repair.' });
  expect(second.status).toBe(201);

  const community = await alice.agent.get('/api/complaints/community');
  expect(community.status).toBe(200);
  expect(community.body.meta.total).toBe(2);
  expect(community.body.data.map((row: { id: string }) => row.id)).toEqual([second.body.data.id, id]);
  expect(community.body.data[0]).toMatchObject({ category: 'ELECTRICAL', communitySummary: 'A ceiling fan needs repair.', isMine: false });
  expect(community.body.data[1]).toMatchObject({ category: 'PLUMBING', communitySummary: null, isMine: true });
  for (const row of community.body.data) {
    for (const key of ['residentId', 'residentFirstName', 'resident', 'roomNumberSnapshot', 'title', 'description', 'location', 'history']) {
      expect(row).not.toHaveProperty(key);
    }
  }
  expect((await alice.agent.get('/api/complaints/community').query({ page: 2, pageSize: 1 })).body.data[0].id).toBe(id);
  expect((await alice.agent.get('/api/complaints/community').query({ status: 'RESOLVED' })).body.data).toEqual([]);
  expect((await caretaker.agent.get('/api/complaints/community')).status).toBe(403);

  const aliceList = await alice.agent.get('/api/complaints');
  expect(aliceList.status).toBe(200);
  expect(aliceList.body.meta.total).toBe(1);
  expect(aliceList.body.data.map((row: { id: string }) => row.id)).toEqual([id]);
  expect(aliceList.body.data[0]).toMatchObject({ residentFirstName: 'Test' });
  expect((await caretaker.agent.get('/api/complaints')).body.data).toEqual(expect.arrayContaining([expect.objectContaining({ id, residentFirstName: 'Test' })]));
  const bobList = await bob.agent.get('/api/complaints');
  expect(bobList.body.meta.total).toBe(1);
  expect(bobList.body.data[0].residentId).toBe(bob.user.id);
  expect((await alice.agent.get('/api/complaints/summary')).body.data).toMatchObject({ OPEN: 1, IN_PROGRESS: 0, RESOLVED: 0, total: 1, overdue: 0 });
  expect((await bob.agent.get('/api/complaints/summary')).body.data.total).toBe(1);
  expect((await bob.agent.get('/api/complaints/' + id)).status).toBe(404);
  expect((await alice.agent.get('/api/complaints/invalid')).status).toBe(400);
  const detail = await alice.agent.get('/api/complaints/' + id);
  expect(detail.status).toBe(200);
  expect(detail.body.data).not.toHaveProperty('resident');
  expect((await change(alice.agent, alice.token, id, 'priority', { priority: 'HIGH', expectedVersion: 0 })).status).toBe(403);
  expect((await change(alice.agent, alice.token, id, 'status', { status: 'IN_PROGRESS', expectedVersion: 0 })).status).toBe(403);
  expect((await change(bob.agent, bob.token, id, 'priority', { priority: 'HIGH', expectedVersion: 0 })).status).toBe(403);
  expect((await prisma.complaint.findUniqueOrThrow({ where: { id } })).version).toBe(0);
}, 120000);
