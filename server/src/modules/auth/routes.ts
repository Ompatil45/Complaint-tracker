import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from '../../middleware/authenticate.js';
import { csrf, requireJsonOrigin } from '../../middleware/csrf.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../lib/errors.js';
import { loginSchema, registerSchema } from './schemas.js';
import * as controller from './controller.js';

export const authRoutes = Router();

const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) => next(new ApiError(429, 'RATE_LIMIT', 'Too many attempts. Try again later.')),
});

authRoutes.post('/register', authLimit, requireJsonOrigin, validate(registerSchema), controller.register);
authRoutes.post('/login', authLimit, requireJsonOrigin, validate(loginSchema), controller.login);
authRoutes.get('/me', authenticate, controller.me);
authRoutes.post('/logout', authenticate, csrf, controller.logout);
