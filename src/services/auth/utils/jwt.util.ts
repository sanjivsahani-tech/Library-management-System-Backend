import jwt, { type SignOptions } from 'jsonwebtoken';

import { env } from '../../../config/env.js';
import { AppError } from '../../../shared/errors/app-error.js';
import type { JwtAccessTokenPayload } from '../types/auth.types.js';

const accessTokenOptions = {
  expiresIn: env.JWT_ACCESS_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
  issuer: env.JWT_ISSUER,
} satisfies SignOptions;

export function generateAccessToken(payload: JwtAccessTokenPayload) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, accessTokenOptions);
}

export function verifyAccessToken(token: string) {
  try {
    const decodedToken = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: env.JWT_ISSUER,
    });

    if (
      typeof decodedToken !== 'object' ||
      decodedToken === null ||
      typeof decodedToken.sub !== 'string' ||
      typeof decodedToken.email !== 'string' ||
      !Array.isArray(decodedToken.roles) ||
      decodedToken.type !== 'access'
    ) {
      throw new AppError(401, 'INVALID_TOKEN', 'Access token payload is invalid.');
    }

    return decodedToken as JwtAccessTokenPayload;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(401, 'INVALID_TOKEN', 'Access token is invalid or expired.');
  }
}
