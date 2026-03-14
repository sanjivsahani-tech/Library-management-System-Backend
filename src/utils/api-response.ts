import type { Response } from 'express';

import type { PaginationMeta } from '../shared/utils/pagination.js';

type ApiMeta = Record<string, unknown>;

type ResponseOptions = {
  statusCode?: number;
  message?: string;
  meta?: ApiMeta;
};

type ErrorPayload = {
  code: string;
  message: string;
  details?: unknown;
};

export function sendSuccess<T>(
  response: Response,
  data: T,
  options: ResponseOptions = {},
) {
  const payload = {
    success: true,
    ...(options.message ? { message: options.message } : {}),
    data,
    ...(options.meta ? { meta: options.meta } : {}),
  };

  return response.status(options.statusCode ?? 200).json(payload);
}

export function sendCreated<T>(
  response: Response,
  data: T,
  options: Omit<ResponseOptions, 'statusCode'> = {},
) {
  return sendSuccess(response, data, {
    ...options,
    statusCode: 201,
  });
}

export function sendAccepted<T>(
  response: Response,
  data: T,
  options: Omit<ResponseOptions, 'statusCode'> = {},
) {
  return sendSuccess(response, data, {
    ...options,
    statusCode: 202,
  });
}

export function sendPaginated<T>(
  response: Response,
  items: T[],
  pagination: PaginationMeta,
  options: Omit<ResponseOptions, 'meta'> = {},
) {
  return sendSuccess(
    response,
    { items, pagination },
    options,
  );
}

export function sendError(
  response: Response,
  error: ErrorPayload,
  options: ResponseOptions = {},
) {
  return response.status(options.statusCode ?? 500).json({
    success: false,
    ...(options.message ? { message: options.message } : {}),
    error: {
      code: error.code,
      message: error.message,
      ...(error.details !== undefined ? { details: error.details } : {}),
    },
    ...(options.meta ? { meta: options.meta } : {}),
  });
}

export function sendNoContent(response: Response) {
  return response.status(204).send();
}
