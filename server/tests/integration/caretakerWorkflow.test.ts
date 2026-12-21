import { expect, it } from 'vitest';
import { caretakerEmail, change, complaint, prisma, signIn, submit } from './setup.js';

const { setStatus } = await import('../../src/modules/complaints/service.js');

it('supports caretaker search, stable pagination, guarded updates and atomic resolution history', async () => {
  const alice = await signIn('alice@example.test', 'A-012');
  const bob = await signIn('bob@example.test', 'B-204');
  const caretaker = await signIn(caretakerEmail);
  const firstComplaint = await submit(alice.agent, alice.token);
  const secondComplaint = await submit(bob.agent, bob.token, { ...complaint, title: 'Broken fan', category: 'ELECTRICAL' });
  expect([firstComplaint.status, secondComplaint.status]).toEqual([201, 201]);
  const id = firstComplaint.body.data.id;
  const secondId = secondComplaint.body.data.id;

  expect((await caretaker.agent.get('/api/complaints/summary')).body.data).toMatchObject({ OPEN: 2, IN_PROGRESS: 0, RESOLVED: 0, total: 2, overdue: 0 });
  expect((await caretaker.agent.get('/api/complaints').query({ q: 'LEAKING' })).body.meta.total).toBe(1);
  expect((await caretaker.agent.get('/api/complaints').query({ q: 'a-012', category: 'PLUMBING', status: 'OPEN' })).body.meta.total).toBe(1);
  expect((await caretaker.agent.get('/api/complaints').query({ q: 'a-012', category: 'ELECTRICAL' })).body.meta.total).toBe(0);
  const empty = await caretaker.agent.get('/api/complaints').query({ q: '.*' });
  expect(empty.status).toBe(200);
  expect(empty.body.data).toEqual([]);
  expect(empty.body.meta.total).toBe(0);

  const older = new Date(Date.now() - 49 * 3600000);
  await prisma.complaint.updateMany({ where: { id: { in: [id, secondId] } }, data: { createdAt: older } });
  const first = await caretaker.agent.get('/api/complaints').query({ pageSize: 1, page: 1 });
  const second = await caretaker.agent.get('/api/complaints').query({ pageSize: 1, page: 2 });
  expect(first.body.meta.total).toBe(2);
  expect([first.body.data[0].id, second.body.data[0].id]).toEqual([id, secondId].sort().reverse());
  expect((await caretaker.agent.get('/api/complaints').query({ pageSize: 51 })).status).toBe(400);
  const detail = await caretaker.agent.get('/api/complaints/' + id);
  expect(detail.status).toBe(200);
  expect(detail.body.data.resident).toMatchObject({ email: 'alice@example.test', roomNumber: 'A-012' });
  expect(detail.body.data.resident).not.toHaveProperty('passwordHash');
  expect(detail.body.data.isOverdue).toBe(true);
  expect((await caretaker.agent.get('/api/complaints/summary')).body.data.overdue).toBe(2);

  const update = (action: 'priority' | 'status', body: object) => change(caretaker.agent, caretaker.token, id, action, body);
  expect((await update('priority', { priority: 'URGENT', expectedVersion: 0 })).status).toBe(422);
  const priority = await update('priority', { priority: 'HIGH', expectedVersion: 0 });
  expect(priority.status).toBe(200);
  expect(priority.body.data).toMatchObject({ priority: 'HIGH', version: 1, createdAt: older.toISOString(), isOverdue: true });
  expect(priority.body.data.history).toHaveLength(1);
  expect((await update('priority', { priority: 'LOW', expectedVersion: 0 })).status).toBe(409);
  expect((await update('status', { status: 'RESOLVED', note: 'Fixed', expectedVersion: 1 })).status).toBe(409);
  expect((await update('status', { status: 'OPEN', expectedVersion: 1 })).status).toBe(409);

  const race = await Promise.all([update('status', { status: 'IN_PROGRESS', expectedVersion: 1 }), update('status', { status: 'IN_PROGRESS', expectedVersion: 1 })]);
  expect(race.map(response => response.status).sort()).toEqual([200, 409]);
  expect(race.find(response => response.status === 200)?.body.data).toMatchObject({ status: 'IN_PROGRESS', version: 2, createdAt: older.toISOString(), isOverdue: true });
  expect((await update('status', { status: 'OPEN', expectedVersion: 2 })).status).toBe(409);
  expect((await update('status', { status: 'RESOLVED', expectedVersion: 2 })).status).toBe(422);
  expect((await update('status', { status: 'RESOLVED', note: '  ', expectedVersion: 2 })).status).toBe(422);

  // A history write failure must roll back the status and version change.
  await expect(setStatus({ ...caretaker.user, id: 'invalid-id' }, id, { status: 'RESOLVED', note: 'Failed test write', expectedVersion: 2 })).rejects.toThrow();
  expect(await prisma.complaint.findUnique({ where: { id } })).toMatchObject({ status: 'IN_PROGRESS', version: 2 });
  expect(await prisma.statusHistory.count({ where: { complaintId: id } })).toBe(2);

  const resolved = await update('status', { status: 'RESOLVED', note: ' Fixed the tap ', expectedVersion: 2 });
  expect(resolved.status).toBe(200);
  expect(resolved.body.data).toMatchObject({ status: 'RESOLVED', version: 3, isOverdue: false, createdAt: older.toISOString(), resolvedAt: expect.any(String) });
  expect(resolved.body.data.history.map((row: { toStatus: string }) => row.toStatus)).toEqual(['OPEN', 'IN_PROGRESS', 'RESOLVED']);
  expect(resolved.body.data.history[1]).toMatchObject({ fromStatus: 'OPEN', actorId: caretaker.user.id, actor: { role: 'CARETAKER' } });
  expect(resolved.body.data.history[2]).toMatchObject({ fromStatus: 'IN_PROGRESS', actorId: caretaker.user.id, note: 'Fixed the tap', createdAt: resolved.body.data.resolvedAt });
  const residentView = await alice.agent.get('/api/complaints/' + id);
  expect(residentView.body.data.status).toBe('RESOLVED');
  expect(residentView.body.data.history).toHaveLength(3);
  expect((await update('status', { status: 'IN_PROGRESS', expectedVersion: 3 })).status).toBe(409);
  expect((await bob.agent.get('/api/complaints/summary')).body.data.overdue).toBe(1);
  expect((await alice.agent.get('/api/complaints/summary')).body.data.overdue).toBe(0);
  expect((await caretaker.agent.get('/api/complaints/summary')).body.data).toMatchObject({ OPEN: 1, IN_PROGRESS: 0, RESOLVED: 1, total: 2, overdue: 1 });
  const absent = '0123456789abcdef01234567';
  expect((await caretaker.agent.get('/api/complaints/' + absent)).status).toBe(404);
  expect((await change(caretaker.agent, caretaker.token, absent, 'priority', { priority: 'HIGH', expectedVersion: 0 })).status).toBe(404);
  expect((await change(caretaker.agent, caretaker.token, absent, 'status', { status: 'IN_PROGRESS', expectedVersion: 0 })).status).toBe(404);
}, 120000);
