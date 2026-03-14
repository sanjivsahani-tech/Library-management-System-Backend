import { AppError } from './app-error.js';

export class NotFoundError extends AppError {
  constructor(message = 'Requested resource was not found.', details?: unknown) {
    super(404, 'NOT_FOUND', message, details);
  }
}
