import type { RequestHandler } from 'express';
import { cookieOptions, sessionCookie, sessionDuration } from '../../middleware/authenticate.js';
import { createCsrfToken } from '../../middleware/csrf.js';
import * as auth from './service.js';

export const register: RequestHandler = async (_req, res) => {
  const user = await auth.register(res.locals.validated.body);
  res.status(201).json({ data: user });
};

export const login: RequestHandler = async (_req, res) => {
  const { user, token } = await auth.login(res.locals.validated.body);
  res.cookie(sessionCookie, token, { ...cookieOptions, maxAge: sessionDuration });
  res.json({ data: { user, csrfToken: createCsrfToken(token) } });
};

export const me: RequestHandler = (_req, res) => {
  res.json({ data: { user: res.locals.user, csrfToken: res.locals.csrfToken } });
};

export const logout: RequestHandler = async (_req, res) => {
  await auth.logout(res.locals.sessionId);
  res.clearCookie(sessionCookie, cookieOptions).sendStatus(204);
};
