import { AppError } from './app-error.js';

export class ValidationError extends AppError {
  constructor(message = 'Request validation failed.', details?: unknown) {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}
