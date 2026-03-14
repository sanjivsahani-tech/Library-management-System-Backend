import type { RequestHandler } from 'express';

import { AppError } from '../../../shared/errors/app-error.js';
import { authRepository } from '../repositories/auth.repository.js';
import type { AuthenticatedUser } from '../types/auth.types.js';
import { verifyAccessToken } from '../utils/jwt.util.js';

function toAuthenticatedUser(user: {
  _id: { toString(): string };
  email: string;
  roles: AuthenticatedUser['roles'];
  status: AuthenticatedUser['status'];
}): AuthenticatedUser {
  return {
    id: user._id.toString(),
    email: user.email,
    roles: user.roles,
    status: user.status,
  };
}

function extractBearerToken(authorizationHeader?: string) {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, token] = authorizationHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return null;
  }

  return token;
}

async function resolveAuthenticatedUser(token: string) {
  const payload = verifyAccessToken(token);
  const user = await authRepository.findById(payload.sub);

  if (!user || user.isDeleted) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authenticated user was not found.');
  }

  if (user.status !== 'ACTIVE') {
    throw new AppError(403, 'USER_DISABLED', 'User account is not active.');
  }

  return toAuthenticatedUser(user);
}

export const authenticate: RequestHandler = async (request, _response, next) => {
  try {
    const token = extractBearerToken(request.header('authorization'));

    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Bearer token is required.');
    }

    request.authUser = await resolveAuthenticatedUser(token);
    next();
  } catch (error) {
    next(error);
  }
};

export const authenticateOptional: RequestHandler = async (
  request,
  _response,
  next,
) => {
  try {
    const token = extractBearerToken(request.header('authorization'));

    if (!token) {
      next();
      return;
    }

    request.authUser = await resolveAuthenticatedUser(token);
    next();
  } catch (error) {
    next(error);
  }
};
