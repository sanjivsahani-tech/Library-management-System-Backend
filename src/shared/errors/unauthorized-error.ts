import { AppError } from './app-error.js';

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication is required.', details?: unknown) {
    super(401, 'UNAUTHORIZED', message, details);
  }
}
