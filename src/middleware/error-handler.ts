import type { ErrorRequestHandler, Request } from 'express';
import mongoose from 'mongoose';

import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { BadRequestError } from '../shared/errors/bad-request-error.js';
import { BaseError } from '../shared/errors/base-error.js';
import { ConflictError } from '../shared/errors/conflict-error.js';
import { ValidationError } from '../shared/errors/validation-error.js';
import { sendError } from '../utils/api-response.js';

type NormalizedError = {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
};

type HttpError = Error & {
  statusCode?: number;
  code?: string;
  details?: unknown;
  expose?: boolean;
};

type LoggedRequest = Request & {
  id?: string;
  log?: typeof logger;
};

function isHttpError(error: unknown): error is HttpError {
  return error instanceof Error;
}

function isDuplicateKeyError(
  error: unknown,
): error is { code: number; keyValue?: Record<string, unknown> } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

function isBodyParserSyntaxError(
  error: unknown,
): error is SyntaxError & { body: unknown } {
  return error instanceof SyntaxError && 'body' in error;
}

function normalizeError(error: unknown): NormalizedError {
  if (error instanceof BaseError) {
    return {
      statusCode: error.statusCode,
      code: error.code,
      message:
        error.expose || env.NODE_ENV !== 'production'
          ? error.message
          : 'An unexpected error occurred.',
      details: error.details,
    };
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const validationError = new ValidationError(
      'Request validation failed.',
      Object.values(error.errors).map((fieldError) => ({
        field: fieldError.path,
        message: fieldError.message,
      })),
    );

    return {
      statusCode: validationError.statusCode,
      code: validationError.code,
      message: validationError.message,
      details: validationError.details,
    };
  }

  if (error instanceof mongoose.Error.CastError) {
    const castError = new BadRequestError(
      `Invalid value provided for ${error.path}.`,
    );

    return {
      statusCode: castError.statusCode,
      code: 'INVALID_IDENTIFIER',
      message: castError.message,
      details: castError.details,
    };
  }

  if (isDuplicateKeyError(error)) {
    const conflictError = new ConflictError(
      'A resource with the provided unique field already exists.',
      error.keyValue,
    );

    return {
      statusCode: conflictError.statusCode,
      code: 'DUPLICATE_KEY',
      message: conflictError.message,
      details: conflictError.details,
    };
  }

  if (isBodyParserSyntaxError(error)) {
    const syntaxError = new BadRequestError('Malformed JSON payload received.');

    return {
      statusCode: syntaxError.statusCode,
      code: 'INVALID_JSON',
      message: syntaxError.message,
      details: syntaxError.details,
    };
  }

  if (isHttpError(error)) {
    const statusCode =
      typeof error.statusCode === 'number' && error.statusCode >= 400
        ? error.statusCode
        : 500;

    return {
      statusCode,
      code:
        error.code ??
        (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_FAILED'),
      message:
        statusCode >= 500 && env.NODE_ENV === 'production'
          ? 'An unexpected error occurred.'
          : error.message,
      details: error.details,
    };
  }

  return {
    statusCode: 500,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred.',
  };
}

export const errorHandler: ErrorRequestHandler = (
  error,
  request,
  response,
  _next,
) => {
  const normalizedError = normalizeError(error);
  const requestLogger = (request as LoggedRequest).log ?? logger;
  const logLevel = normalizedError.statusCode >= 500 ? 'error' : 'warn';

  requestLogger[logLevel](
    {
      err: error,
      requestId: (request as LoggedRequest).id,
      method: request.method,
      path: request.originalUrl,
    },
    'Request processing failed.',
  );

  if (response.headersSent) {
    return;
  }

  const errorDetails =
    normalizedError.details !== undefined ||
    (env.NODE_ENV !== 'production' && error instanceof Error)
      ? {
          ...(normalizedError.details !== undefined
            ? { context: normalizedError.details }
            : {}),
          ...(env.NODE_ENV !== 'production' && error instanceof Error
            ? { stack: error.stack }
            : {}),
        }
      : undefined;

  sendError(
    response,
    {
      code: normalizedError.code,
      message: normalizedError.message,
      ...(errorDetails ? { details: errorDetails } : {}),
    },
    {
      statusCode: normalizedError.statusCode,
      meta: {
        requestId: (request as LoggedRequest).id,
      },
    },
  );
};
