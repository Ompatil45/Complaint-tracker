import type { Complaint } from '@prisma/client';
import { overdueCutoff } from '../../lib/clock.js';

export function isOverdue(complaint: Pick<Complaint, 'status' | 'createdAt'>, now: Date) {
  return complaint.status !== 'RESOLVED' && complaint.createdAt < overdueCutoff(now);
}

export function serializeComplaint<T extends Complaint>(complaint: T, now: Date) {
  return { ...complaint, isOverdue: isOverdue(complaint, now) };
}
