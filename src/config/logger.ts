import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

import pino from 'pino';
import { pinoHttp } from 'pino-http';

import { env } from './env.js';

const transport =
  env.NODE_ENV === 'development'
    ? pino.transport({
        target: 'pino-pretty',
        options: {
          colorize: true,
          ignore: 'pid,hostname',
          translateTime: 'SYS:standard',
        },
      })
    : undefined;

export const logger = pino(
  {
    name: env.APP_NAME,
    level: env.LOG_LEVEL,
    messageKey: 'message',
    base: {
      service: env.APP_NAME,
      environment: env.NODE_ENV,
    },
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'req.body.password',
        'req.body.passwordHash',
        'req.body.refreshToken',
        'password',
        'passwordHash',
      ],
      remove: true,
    },
    serializers: {
      err: pino.stdSerializers.err,
      req(request: IncomingMessage & { id?: string }) {
        return {
          id: request.id,
          method: request.method,
          url: request.url,
        };
      },
      res(response: ServerResponse) {
        return {
          statusCode: response.statusCode,
        };
      },
    },
  },
  transport,
);

export function createServiceLogger(serviceName: string) {
  return logger.child({ module: serviceName });
}

export function createJobLogger(jobName: string) {
  return logger.child({ job: jobName });
}

export const httpLogger = pinoHttp({
  logger,
  genReqId(request: IncomingMessage, response: ServerResponse) {
    const incomingRequestId = request.headers['x-request-id'];

    if (typeof incomingRequestId === 'string' && incomingRequestId.length > 0) {
      response.setHeader('x-request-id', incomingRequestId);
      return incomingRequestId;
    }

    const generatedRequestId = randomUUID();
    response.setHeader('x-request-id', generatedRequestId);
    return generatedRequestId;
  },
  autoLogging: {
    ignore(request) {
      return request.url === '/' || request.url?.includes('/health') === true;
    },
  },
  customProps(request) {
    return {
      requestId: (request as IncomingMessage & { id?: string }).id,
    };
  },
  customLogLevel(
    _request: IncomingMessage,
    response: ServerResponse,
    error?: Error,
  ) {
    if (error || response.statusCode >= 500) {
      return 'error';
    }

    if (response.statusCode >= 400) {
      return 'warn';
    }

    return 'info';
  },
  customSuccessMessage(
    request: IncomingMessage,
    response: ServerResponse,
    _responseTime: number,
  ) {
    return `${request.method} ${request.url} completed with status ${response.statusCode}.`;
  },
  customErrorMessage(
    request: IncomingMessage,
    _response: ServerResponse,
    error: Error,
  ) {
    return `${request.method} ${request.url} failed: ${error.message}`;
  },
});
