import { AppError } from './app-error.js';

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict detected.', details?: unknown) {
    super(409, 'CONFLICT', message, details);
  }
}
