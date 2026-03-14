import { Router } from 'express';

import { validateRequest } from '../../../shared/middleware/validate-request.js';
import { authController } from '../controllers/auth.controller.js';
import {
  authenticate,
  authenticateOptional,
} from '../middleware/auth.middleware.js';
import {
  loginBodySchema,
  registerBodySchema,
} from '../validations/auth.validation.js';

export const authRouter = Router();

authRouter.post(
  '/login',
  validateRequest({ body: loginBodySchema }),
  authController.login,
);

authRouter.post(
  '/register',
  authenticateOptional,
  validateRequest({ body: registerBodySchema }),
  authController.register,
);

authRouter.get('/me', authenticate, authController.getCurrentUser);
