import { expect, it } from 'vitest';
import { z } from 'zod';
import { ApiError, validationErrors } from '../../src/lib/errors.js';
import { hashPassword, verifyPassword } from '../../src/lib/password.js';
import { loginSchema, registerSchema } from '../../src/modules/auth/schemas.js';
import { createSchema, idSchema, listSchema, prioritySchema, statusSchema } from '../../src/modules/complaints/schemas.js';

const registration = { name: ' Test Resident ', email: ' ALICE@Example.Test ', password: ' fictional password ', roomNumber: ' A-012 ' };
const complaint = { title: ' Leaking tap ', description: ' The tap is leaking. ', category: 'PLUMBING', location: ' Bathroom ' };

it('normalizes only appropriate registration/login fields and rejects invalid input', () => {
  expect(registerSchema.parse(registration)).toEqual({ name: 'Test Resident', email: 'alice@example.test', password: registration.password, roomNumber: 'A-012' });
  expect(loginSchema.parse({ email: registration.email, password: registration.password })).toEqual({ email: 'alice@example.test', password: registration.password });
  for (const input of [{ role: 'CARETAKER' }, { name: ' ' }, { name: 'x'.repeat(81) }, { roomNumber: '' }, { roomNumber: 'x'.repeat(21) }, { email: 'invalid' }, { password: 'a'.repeat(11) }, { password: 'a'.repeat(129) }]) {
    expect(registerSchema.safeParse({ ...registration, ...input }).success).toBe(false);
  }
  expect(loginSchema.safeParse({ email: registration.email, password: '', role: 'RESIDENT' }).success).toBe(false);
});

it('accepts only allowed complaint creation fields, trims text and enforces lengths', () => {
  expect(createSchema.parse(complaint)).toMatchObject({ title: 'Leaking tap', description: 'The tap is leaking.', location: 'Bathroom' });
  for (const input of [{ role: 'CARETAKER' }, { residentId: 'other' }, { status: 'RESOLVED' }, { priority: 'HIGH' }, { history: [] }, { version: 5 }, { title: 'abcd' }, { title: 'a'.repeat(121) }, { description: 'short' }, { description: 'a'.repeat(3001) }, { category: 'INVALID' }, { location: 'a' }, { location: 'a'.repeat(121) }]) {
    expect(createSchema.safeParse({ ...complaint, ...input }).success).toBe(false);
  }
});

it('validates bounded pagination, filters and ObjectIds', () => {
  expect(listSchema.parse({})).toEqual({ page: 1, pageSize: 20 });
  expect(listSchema.parse({ page: '2', pageSize: '50', q: ' tap ', category: 'PLUMBING', status: 'OPEN' })).toMatchObject({ page: 2, pageSize: 50, q: 'tap' });
  for (const query of [{ page: '-1' }, { page: '0' }, { page: '1.5' }, { page: '1000001' }, { pageSize: '51' }, { page: ['1', '2'] }, { q: 'x'.repeat(101) }, { status: 'INVALID' }, { category: 'INVALID' }, { extra: 'x' }]) {
    expect(listSchema.safeParse(query).success).toBe(false);
  }
  expect(idSchema.safeParse({ id: '0123456789ABCDEF01234567' }).success).toBe(true);
  expect(idSchema.safeParse({ id: 'invalid' }).success).toBe(false);
});

it('validates versioned updates and requires a nonblank resolution note', () => {
  expect(prioritySchema.safeParse({ priority: 'HIGH', expectedVersion: 0 }).success).toBe(true);
  for (const expectedVersion of [-1, 0.5, '0', 2147483647]) {
    expect(prioritySchema.safeParse({ priority: 'HIGH', expectedVersion }).success).toBe(false);
    expect(statusSchema.safeParse({ status: 'IN_PROGRESS', expectedVersion }).success).toBe(false);
  }
  expect(prioritySchema.safeParse({ priority: 'INVALID', expectedVersion: 0 }).success).toBe(false);
  expect(statusSchema.safeParse({ status: 'INVALID', expectedVersion: 0 }).success).toBe(false);
  expect(statusSchema.safeParse({ status: 'IN_PROGRESS', expectedVersion: 0 }).success).toBe(true);
  expect(statusSchema.safeParse({ status: 'RESOLVED', expectedVersion: 1 }).success).toBe(false);
  expect(statusSchema.safeParse({ status: 'RESOLVED', note: '  ', expectedVersion: 1 }).success).toBe(false);
  expect(statusSchema.safeParse({ status: 'RESOLVED', note: 'a'.repeat(2001), expectedVersion: 1 }).success).toBe(false);
  expect(statusSchema.parse({ status: 'RESOLVED', note: ' Fixed ', expectedVersion: 1 }).note).toBe('Fixed');
});

it('provides field-specific and form-level errors in the API error contract', () => {
  const result = z.strictObject({ title: z.string().min(5) }).safeParse({ title: 'x', extra: true });
  expect(result.success).toBe(false);
  if (result.success) throw new Error('Expected invalid input');
  const error = new ApiError(422, 'VALIDATION_ERROR', 'Check the submitted values.', validationErrors(result.error));
  expect(error).toBeInstanceOf(Error);
  expect(error.status).toBe(422);
  expect(error.fieldErrors?.title).toHaveLength(1);
  expect(error.fieldErrors?._form).toHaveLength(1);
});

it('preserves password whitespace and hashes with Argon2id and independent salts', async () => {
  const password = registration.password;
  const hash = await hashPassword(password);
  expect(hash).toMatch(/^\$argon2id\$/);
  expect(await hashPassword(password)).not.toBe(hash);
  expect(await verifyPassword(hash, password)).toBe(true);
  expect(await verifyPassword(hash, password.trim())).toBe(false);
});
