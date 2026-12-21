import { afterEach, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError, validationErrors } from '../src/lib/errors.js';
import { currentTime, overdueCutoff } from '../src/lib/clock.js';
import { hashPassword, verifyPassword } from '../src/lib/password.js';

afterEach(() => vi.useRealTimers());

it('keeps the API error contract and validation messages', () => {
  const result = z.strictObject({ title: z.string().min(5) }).safeParse({ title: 'x', extra: true });
  expect(result.success).toBe(false);
  if (result.success) throw new Error('Expected invalid input');
  const error = new ApiError(422, 'VALIDATION_ERROR', 'Check the submitted values.', validationErrors(result.error));
  expect(error).toBeInstanceOf(Error);
  expect(error.status).toBe(422);
  expect(error.fieldErrors?.title).toHaveLength(1);
  expect(error.fieldErrors?._form).toHaveLength(1);
});

it('uses the server clock and a 48-hour cutoff', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-21T12:00:00Z'));
  expect(currentTime().toISOString()).toBe('2026-12-21T12:00:00.000Z');
  expect(overdueCutoff(currentTime()).toISOString()).toBe('2026-12-19T12:00:00.000Z');
});

it('hashes with Argon2id and preserves password whitespace', async () => {
  const password = ' fictional password ';
  const hash = await hashPassword(password);
  expect(hash).toMatch(/^\$argon2id\$/);
  expect(await hashPassword(password)).not.toBe(hash);
  expect(await verifyPassword(hash, password)).toBe(true);
  expect(await verifyPassword(hash, password.trim())).toBe(false);
});
