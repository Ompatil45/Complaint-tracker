import { flattenError, type ZodError } from 'zod';

export type FieldErrors = Record<string, string[] | undefined>;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
  }
}

export function validationErrors(error: ZodError): FieldErrors {
  const { fieldErrors, formErrors } = flattenError(error);
  return formErrors.length ? { ...fieldErrors, _form: formErrors } : fieldErrors;
}
