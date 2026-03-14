import compression from 'compression';
import cors, { type CorsOptions } from 'cors';
import express from 'express';
import helmet from 'helmet';

import { env } from './config/env.js';
import { httpLogger } from './config/logger.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { registerBaseRoutes } from './routes/index.js';
import { sendSuccess } from './utils/api-response.js';

const JSON_PAYLOAD_LIMIT = '1mb';

function buildCorsOptions(): CorsOptions {
  if (env.CORS_ORIGIN === '*') {
    return {
      origin: true,
      credentials: true,
    };
  }

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    credentials: true,
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Origin is not allowed by CORS.'));
    },
  };
}

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(httpLogger);
  app.use(helmet());
  app.use(cors(buildCorsOptions()));
  app.use(compression());
  app.use(express.json({ limit: JSON_PAYLOAD_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: JSON_PAYLOAD_LIMIT }));

  app.get('/', (_request, response) => {
    return sendSuccess(
      response,
      {
        name: env.APP_NAME,
        environment: env.NODE_ENV,
        version: '1.0.0',
      },
      {
        message: 'Library Management System backend is running.',
      },
    );
  });

  registerBaseRoutes(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
