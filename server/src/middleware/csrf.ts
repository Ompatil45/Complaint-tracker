import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import { env } from '../config/env.js';
import { ApiError } from '../lib/errors.js';

export function createCsrfToken(sessionToken: string) {
  return createHmac('sha256', sessionToken).update('csrf-token').digest('hex');
}

function checkJsonOrigin(req: Request) {
  if (!env.FRONTEND_ORIGIN || req.get('Origin') !== env.FRONTEND_ORIGIN) {
    throw new ApiError(403, 'FORBIDDEN_ORIGIN', 'Origin is not allowed.');
  }
  if (!req.is('application/json')) {
    throw new ApiError(415, 'JSON_REQUIRED', 'Use application/json.');
  }
}

export const requireJsonOrigin: RequestHandler = (req, _res, next) => {
  checkJsonOrigin(req);
  next();
};

export const csrf: RequestHandler = (req, res, next) => {
  checkJsonOrigin(req);

  const expected: unknown = res.locals.csrfToken;
  const supplied = req.get('X-CSRF-Token') ?? '';

  if (typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected) ||
      !/^[a-f0-9]{64}$/.test(supplied) ||
      !timingSafeEqual(Buffer.from(supplied, 'hex'), Buffer.from(expected, 'hex'))) {
    throw new ApiError(403, 'CSRF_INVALID', 'Invalid CSRF token.');
  }

  next();
};
