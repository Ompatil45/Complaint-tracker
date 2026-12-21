import type { Role } from '@prisma/client';
import type { RequestHandler } from 'express';
import type { AuthenticatedUser } from './authenticate.js';
import { ApiError } from '../lib/errors.js';

export function authorize(role: Role): RequestHandler {
  return (_req, res, next) => {
    const user: AuthenticatedUser | undefined = res.locals.user;
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.');
    if (user.role !== role) throw new ApiError(403, 'FORBIDDEN', 'Access denied.');
    next();
  };
}
