import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

import { AppError } from '../errors/app-error.js';

type ValidationSchema = {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
};

function formatIssues(
  source: 'body' | 'params' | 'query',
  issues: Array<{ path: (string | number)[]; message: string; code: string }>,
) {
  return issues.map((issue) => ({
    source,
    path: issue.path.join('.') || source,
    message: issue.message,
    code: issue.code,
  }));
}

export function validateRequest(schema: ValidationSchema): RequestHandler {
  return (request, _response, next) => {
    const validationErrors: unknown[] = [];

    if (schema.params) {
      const paramsResult = schema.params.safeParse(request.params);

      if (!paramsResult.success) {
        validationErrors.push(...formatIssues('params', paramsResult.error.issues));
      } else {
        request.params = paramsResult.data;
      }
    }

    if (schema.query) {
      const queryResult = schema.query.safeParse(request.query);

      if (!queryResult.success) {
        validationErrors.push(...formatIssues('query', queryResult.error.issues));
      } else {
        request.query = queryResult.data;
      }
    }

    if (schema.body) {
      const bodyResult = schema.body.safeParse(request.body);

      if (!bodyResult.success) {
        validationErrors.push(...formatIssues('body', bodyResult.error.issues));
      } else {
        request.body = bodyResult.data;
      }
    }

    if (validationErrors.length > 0) {
      next(
        new AppError(
          400,
          'VALIDATION_ERROR',
          'Request validation failed.',
          validationErrors,
        ),
      );
      return;
    }

    next();
  };
}
