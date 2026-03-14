export class BaseError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational: boolean;
  public readonly expose: boolean;

  constructor(options: {
    statusCode: number;
    code: string;
    message: string;
    details?: unknown;
    isOperational?: boolean;
    expose?: boolean;
  }) {
    super(options.message);
    this.name = new.target.name;
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.details = options.details;
    this.isOperational = options.isOperational ?? true;
    this.expose = options.expose ?? options.statusCode < 500;
  }
}
