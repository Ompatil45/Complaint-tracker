import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/errors.js';
import { currentTime, overdueCutoff } from '../../lib/clock.js';
import type { AuthenticatedUser } from '../../middleware/authenticate.js';
import { isOverdue, serializeComplaint } from './serializers.js';
import type { CommunityListInput, CreateInput, ListInput, PriorityInput, StatusInput } from './schemas.js';

const history = {
  orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  include: { actor: { select: { name: true, role: true } } },
} satisfies Prisma.StatusHistoryFindManyArgs;

const resident = { select: { id: true, name: true, email: true, roomNumber: true } } as const;

function scope(actor: AuthenticatedUser): Prisma.ComplaintWhereInput {
  return actor.role === 'RESIDENT' ? { residentId: actor.id } : {};
}

const notFound = () => new ApiError(404, 'NOT_FOUND', 'Complaint not found.');
const conflict = () => new ApiError(409, 'CONFLICT', 'Complaint has changed. Refresh and try again.');

export async function summary(actor: AuthenticatedUser) {
  const now = currentTime();
  const where = scope(actor);
  const [open, inProgress, resolved, overdue] = await Promise.all([
    prisma.complaint.count({ where: { ...where, status: 'OPEN' } }),
    prisma.complaint.count({ where: { ...where, status: 'IN_PROGRESS' } }),
    prisma.complaint.count({ where: { ...where, status: 'RESOLVED' } }),
    prisma.complaint.count({ where: { ...where, status: { not: 'RESOLVED' }, createdAt: { lt: overdueCutoff(now) } } }),
  ]);

  return { data: { OPEN: open, IN_PROGRESS: inProgress, RESOLVED: resolved, total: open + inProgress + resolved, overdue }, meta: { serverNow: now } };
}

export async function list(actor: AuthenticatedUser, input: ListInput) {
  const now = currentTime();
  const { page, pageSize, q, category, status } = input;
  const where = scope(actor);

  if (actor.role === 'CARETAKER') {
    if (category) where.category = category;
    if (status) where.status = status;
    if (q) {
      const literal = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      where.OR = [
        { title: { contains: literal, mode: 'insensitive' } },
        { roomNumberSnapshot: { contains: literal, mode: 'insensitive' } },
      ];
    }
  }

  const [rows, total] = await Promise.all([
    prisma.complaint.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * pageSize, take: pageSize, include: { resident: { select: { name: true } } } }),
    prisma.complaint.count({ where }),
  ]);

  return { data: rows.map(({ resident, ...row }) => ({ ...serializeComplaint(row, now), residentFirstName: resident.name.trim().split(/\s+/)[0] })), meta: { page, pageSize, total, serverNow: now } };
}

export async function community(actor: AuthenticatedUser, input: CommunityListInput) {
  const now = currentTime();
  const { page, pageSize, status, overdue } = input;
  const where: Prisma.ComplaintWhereInput = {
    ...(status ? { status } : {}),
    ...(overdue ? { AND: [{ status: { not: 'RESOLVED' } }, { createdAt: { lt: overdueCutoff(now) } }] } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.complaint.findMany({
      where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * pageSize, take: pageSize,
      // Only the explicitly shared summary and public complaint metadata belong in this feed.
      select: { id: true, residentId: true, category: true, priority: true, status: true, createdAt: true, communitySummary: true },
    }),
    prisma.complaint.count({ where }),
  ]);
  return {
    data: rows.map(({ residentId, ...row }) => ({ ...row, isMine: residentId === actor.id, isOverdue: isOverdue(row, now) })),
    meta: { page, pageSize, total, serverNow: now },
  };
}

export async function detail(actor: AuthenticatedUser, id: string) {
  const now = currentTime();
  const complaint = await prisma.complaint.findFirst({
    where: { id, ...scope(actor) },
    include: { history, resident: actor.role === 'CARETAKER' ? resident : false },
  });
  if (!complaint) throw notFound();
  return { data: serializeComplaint(complaint, now), meta: { serverNow: now } };
}

export async function create(actor: AuthenticatedUser, input: CreateInput) {
  if (!actor.roomNumber) throw new ApiError(422, 'ROOM_REQUIRED', 'Resident room number is required.');

  const complaint = await prisma.complaint.create({
    data: {
      ...input,
      residentId: actor.id,
      roomNumberSnapshot: actor.roomNumber,
      status: 'OPEN',
      priority: 'MEDIUM',
      history: { create: { actorId: actor.id, toStatus: 'OPEN', note: 'Complaint submitted.' } },
    },
    include: { history },
  });
  const now = currentTime();
  return { data: serializeComplaint(complaint, now), meta: { serverNow: now } };
}

export async function setPriority(id: string, input: PriorityInput) {
  const complaint = await prisma.$transaction(async tx => {
    const current = await tx.complaint.findUnique({ where: { id }, select: { id: true } });
    if (!current) throw notFound();

    const result = await tx.complaint.updateMany({
      where: { id, version: input.expectedVersion },
      data: { priority: input.priority, version: { increment: 1 } },
    });
    if (result.count !== 1) throw conflict();

    return tx.complaint.findUniqueOrThrow({ where: { id }, include: { history, resident } });
  });
  const now = currentTime();
  return { data: serializeComplaint(complaint, now), meta: { serverNow: now } };
}

export async function setStatus(actor: AuthenticatedUser, id: string, input: StatusInput) {
  const now = currentTime();
  const complaint = await prisma.$transaction(async tx => {
    const current = await tx.complaint.findUnique({ where: { id } });
    if (!current) throw notFound();
    if (current.version !== input.expectedVersion) throw conflict();

    const allowed = (current.status === 'OPEN' && input.status === 'IN_PROGRESS') ||
      (current.status === 'IN_PROGRESS' && input.status === 'RESOLVED');
    if (!allowed) throw new ApiError(409, 'INVALID_TRANSITION', 'Invalid status transition.');

    const result = await tx.complaint.updateMany({
      where: { id, version: input.expectedVersion, status: current.status },
      data: { status: input.status, version: { increment: 1 }, resolvedAt: input.status === 'RESOLVED' ? now : null },
    });
    if (result.count !== 1) throw conflict();

    await tx.statusHistory.create({
      data: { complaintId: id, actorId: actor.id, fromStatus: current.status, toStatus: input.status, note: input.note || null, createdAt: now },
    });

    return tx.complaint.findUniqueOrThrow({ where: { id }, include: { history, resident } });
  });

  return { data: serializeComplaint(complaint, now), meta: { serverNow: now } };
}
