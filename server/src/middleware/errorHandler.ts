import { Prisma } from '@prisma/client';
import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { ApiError, validationErrors, type FieldErrors } from '../lib/errors.js';

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);

  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Something went wrong.';
  let fieldErrors: FieldErrors | undefined;

  if (error instanceof ApiError) {
    ({ status, code, message, fieldErrors } = error);
  } else if (error instanceof ZodError) {
    status = 422;
    code = 'VALIDATION_ERROR';
    message = 'Check the submitted values.';
    fieldErrors = validationErrors(error);
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case 'P2002':
        status = 409;
        code = 'DUPLICATE';
        message = 'This value is already in use.';
        break;
      case 'P2025':
        status = 404;
        code = 'NOT_FOUND';
        message = 'Record not found.';
        break;
      case 'P2034':
        status = 409;
        code = 'CONFLICT';
        message = 'Refresh and try again.';
        break;
    }
  } else if (error?.type === 'entity.parse.failed') {
    status = 400;
    code = 'BAD_JSON';
    message = 'Malformed JSON.';
  } else if (error?.type === 'entity.too.large') {
    status = 413;
    code = 'BODY_TOO_LARGE';
    message = 'Request body is too large.';
  } else if (error?.type === 'charset.unsupported' || error?.type === 'encoding.unsupported') {
    status = 415;
    code = 'UNSUPPORTED_MEDIA_TYPE';
    message = 'Unsupported request encoding.';
  }

  if (status === 500) console.error('Request failed:', res.locals.requestId);

  res.status(status).json({
    error: { code, message, fieldErrors, requestId: res.locals.requestId },
  });
};
