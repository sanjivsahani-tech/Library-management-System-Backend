import type { AuthenticatedUser } from '../services/auth/types/auth.types.js';

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}

export {};
