import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { ApiError, validationErrors } from '../lib/errors.js';

export function validate(schema: ZodType, source: 'body' | 'query' | 'params' = 'body'): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const status = source === 'body' ? 422 : 400;
      const code = source === 'body' ? 'VALIDATION_ERROR' : 'INVALID_' + source.toUpperCase();
      throw new ApiError(status, code, 'Check the submitted values.', validationErrors(result.error));
    }

    res.locals.validated = { ...res.locals.validated, [source]: result.data };
    next();
  };
}
