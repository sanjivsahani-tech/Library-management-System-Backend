import { createServer } from 'node:http';

import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const app = createApp();
const httpServer = createServer(app);
const SHUTDOWN_TIMEOUT_MS = 10_000;

let isShuttingDown = false;

function hasErrorCode(error: unknown): error is Error & { code: string } {
  return error instanceof Error && typeof (error as Error & { code?: unknown }).code === 'string';
}

function registerProcessHandlers() {
  process.on('SIGINT', () => {
    void gracefulShutdown('SIGINT', 0);
  });

  process.on('SIGTERM', () => {
    void gracefulShutdown('SIGTERM', 0);
  });

  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled promise rejection received.');
    void gracefulShutdown('UNHANDLED_REJECTION', 1);
  });

  process.on('uncaughtException', (error) => {
    logger.fatal({ err: error }, 'Uncaught exception received.');
    void gracefulShutdown('UNCAUGHT_EXCEPTION', 1);
  });
}

async function startServer() {
  await connectDatabase();

  await new Promise<void>((resolve) => {
    httpServer.listen(env.PORT, () => {
      resolve();
    });
  });

  logger.info(
    {
      port: env.PORT,
      apiPrefix: env.API_PREFIX,
      environment: env.NODE_ENV,
    },
    'HTTP server started successfully.',
  );
}

async function gracefulShutdown(signal: string, exitCode: number) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  logger.warn({ signal }, 'Graceful shutdown initiated.');

  const forcedShutdownTimer = setTimeout(() => {
    logger.error('Graceful shutdown timed out. Forcing process exit.');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  forcedShutdownTimer.unref();

  try {
    await new Promise<void>((resolve, reject) => {
      httpServer.close((error) => {
        if (error && (!hasErrorCode(error) || error.code !== 'ERR_SERVER_NOT_RUNNING')) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await disconnectDatabase();

    clearTimeout(forcedShutdownTimer);
    logger.info('Graceful shutdown completed.');
    process.exit(exitCode);
  } catch (error) {
    clearTimeout(forcedShutdownTimer);
    logger.error({ err: error }, 'Graceful shutdown failed.');
    process.exit(1);
  }
}

registerProcessHandlers();

void startServer().catch((error) => {
  logger.fatal({ err: error }, 'Application failed to start.');
  process.exit(1);
});
