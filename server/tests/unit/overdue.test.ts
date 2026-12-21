import { afterEach, expect, it, vi } from 'vitest';
import { currentTime, overdueCutoff } from '../../src/lib/clock.js';
import { isOverdue } from '../../src/modules/complaints/serializers.js';

afterEach(() => vi.useRealTimers());

const now = new Date('2026-01-03T00:00:00Z');
const cutoff = new Date('2026-01-01T00:00:00Z');

it('uses the server clock and calculates a UTC 48-hour cutoff', () => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  expect(currentTime()).toEqual(now);
  expect(overdueCutoff(currentTime())).toEqual(cutoff);
});

it.each(['OPEN', 'IN_PROGRESS'] as const)('uses a strict overdue boundary for %s', status => {
  expect(isOverdue({ status, createdAt: new Date(cutoff.getTime() + 1) }, now)).toBe(false);
  expect(isOverdue({ status, createdAt: cutoff }, now)).toBe(false);
  expect(isOverdue({ status, createdAt: new Date(cutoff.getTime() - 1) }, now)).toBe(true);
});

it('never marks resolved complaints overdue, even if very old', () => {
  expect(isOverdue({ status: 'RESOLVED', createdAt: new Date(0) }, now)).toBe(false);
});
