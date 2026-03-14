import dotenv from 'dotenv';

dotenv.config();

const NODE_ENV_VALUES = ['development', 'test', 'production'] as const;
const LOG_LEVEL_VALUES = [
  'fatal',
  'error',
  'warn',
  'info',
  'debug',
  'trace',
  'silent',
] as const;

type NodeEnv = (typeof NODE_ENV_VALUES)[number];
type LogLevel = (typeof LOG_LEVEL_VALUES)[number];

function readString(name: string, fallback?: string) {
  const value = process.env[name]?.trim();

  if (value) {
    return value;
  }

  if (fallback !== undefined) {
    return fallback;
  }

  throw new Error(`Missing required environment variable: ${name}`);
}

function readOptionalString(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    return undefined;
  }

  return value;
}

function readNumber(name: string, fallback: number) {
  const value = process.env[name]?.trim();

  if (!value) {
    return fallback;
  }

  const parsedValue = Number(value);

  if (Number.isNaN(parsedValue) || parsedValue <= 0) {
    throw new Error(`Environment variable ${name} must be a positive number.`);
  }

  return parsedValue;
}

function readEnum<T extends readonly string[]>(
  name: string,
  allowedValues: T,
  fallback: T[number],
) {
  const value = process.env[name]?.trim();

  if (!value) {
    return fallback;
  }

  if (!allowedValues.includes(value)) {
    throw new Error(
      `Environment variable ${name} must be one of: ${allowedValues.join(', ')}`,
    );
  }

  return value as T[number];
}

function normalizeApiPrefix(value: string) {
  const trimmedValue = value.trim();

  if (!trimmedValue.startsWith('/')) {
    return `/${trimmedValue}`;
  }

  return trimmedValue;
}

const nodeEnv = readEnum('NODE_ENV', NODE_ENV_VALUES, 'development');

export const env = Object.freeze({
  NODE_ENV: nodeEnv as NodeEnv,
  APP_NAME: readString('APP_NAME', 'library-management-backend'),
  PORT: readNumber('PORT', 4000),
  API_PREFIX: normalizeApiPrefix(readString('API_PREFIX', '/api/v1')),
  MONGODB_URI: readString(
    'MONGODB_URI',
    'mongodb://127.0.0.1:27017/library_management',
  ),
  CORS_ORIGIN: readString('CORS_ORIGIN', '*'),
  JWT_ACCESS_SECRET: readString(
    'JWT_ACCESS_SECRET',
    'change-this-access-secret',
  ),
  JWT_ACCESS_EXPIRES_IN: readString('JWT_ACCESS_EXPIRES_IN', '1d'),
  JWT_ISSUER: readString('JWT_ISSUER', 'library-management-backend'),
  BCRYPT_SALT_ROUNDS: readNumber('BCRYPT_SALT_ROUNDS', 12),
  INTERNAL_API_KEY: readOptionalString('INTERNAL_API_KEY'),
  LOG_LEVEL: readEnum(
    'LOG_LEVEL',
    LOG_LEVEL_VALUES,
    nodeEnv === 'development' ? 'debug' : 'info',
  ) as LogLevel,
});

export type Env = typeof env;
