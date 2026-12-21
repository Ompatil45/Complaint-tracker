import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import { errorHandler } from './middleware/errorHandler.js';
import { ApiError } from './lib/errors.js';
import { authRoutes } from './modules/auth/routes.js';
import { complaintRoutes } from './modules/complaints/routes.js';

export function createApp(frontendOrigin?: string) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());

  if (frontendOrigin) {
    app.use(cors({ origin: frontendOrigin, credentials: true }));
  }

  app.use((req, res, next) => {
    res.locals.requestId = randomUUID();
    res.setHeader('X-Request-ID', res.locals.requestId);
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ data: { status: 'ok' } });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/complaints', complaintRoutes);

  app.use((_req, _res, next) => {
    next(new ApiError(404, 'NOT_FOUND', 'Route not found.'));
  });

  app.use(errorHandler);

  return app;
}
