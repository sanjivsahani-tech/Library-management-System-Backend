import { BaseError } from './base-error.js';

export class AppError extends BaseError {
  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super({
      statusCode,
      code,
      message,
      details,
    });
  }
}
