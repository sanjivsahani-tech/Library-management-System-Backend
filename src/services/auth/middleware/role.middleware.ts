import type { RequestHandler } from 'express';

import { AppError } from '../../../shared/errors/app-error.js';
import type { UserRole } from '../types/auth.types.js';

export function authorizeRoles(...allowedRoles: UserRole[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.authUser) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
      return;
    }

    const hasRequiredRole = request.authUser.roles.some((role) =>
      allowedRoles.includes(role),
    );

    if (!hasRequiredRole) {
      next(
        new AppError(
          403,
          'FORBIDDEN',
          'You do not have permission to access this resource.',
        ),
      );
      return;
    }

    next();
  };
}
