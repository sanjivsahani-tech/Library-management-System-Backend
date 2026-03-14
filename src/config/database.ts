import mongoose from 'mongoose';

import { env } from './env.js';
import { logger } from './logger.js';

function sanitizeMongoUri(uri: string) {
  try {
    const parsedUri = new URL(uri);

    if (parsedUri.username) {
      parsedUri.username = '***';
    }

    if (parsedUri.password) {
      parsedUri.password = '***';
    }

    return parsedUri.toString();
  } catch {
    return '<redacted>';
  }
}

export async function connectDatabase() {
  if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) {
    return;
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(env.MONGODB_URI, {
    autoIndex: env.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: 10_000,
  });

  logger.info(
    { database: sanitizeMongoUri(env.MONGODB_URI) },
    'MongoDB connection established.',
  );
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState === mongoose.ConnectionStates.disconnected) {
    return;
  }

  await mongoose.disconnect();
  logger.info('MongoDB connection closed.');
}

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB connection lost.');
});

mongoose.connection.on('error', (error) => {
  logger.error({ err: error }, 'MongoDB connection error.');
});
