import { createHash, randomBytes } from 'node:crypto';
import type { RequestHandler } from 'express';
import type { Prisma } from '@prisma/client';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { createCsrfToken } from './csrf.js';
import { ApiError } from '../lib/errors.js';
import { currentTime } from '../lib/clock.js';

export const sessionCookie = 'complaint_session';
export const sessionDuration = 7 * 24 * 60 * 60 * 1000;
export const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export const userSelect = {
  id: true,
  name: true,
  email: true,
  roomNumber: true,
  role: true,
} satisfies Prisma.UserSelect;

export type AuthenticatedUser = Prisma.UserGetPayload<{ select: typeof userSelect }>;

export const createSessionToken = () => randomBytes(32).toString('hex');
export const hashSessionToken = (token: string) => createHash('sha256').update(token).digest('hex');

export const authenticate: RequestHandler = async (req, res, next) => {
  const token: unknown = req.cookies?.[sessionCookie];
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.');
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: { id: true, expiresAt: true, userId: true },
  });

  if (!session || session.expiresAt <= currentTime()) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.');
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: userSelect });
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.');

  res.locals.user = user;
  res.locals.sessionId = session.id;
  res.locals.csrfToken = createCsrfToken(token);
  next();
};
