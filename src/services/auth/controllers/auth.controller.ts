import type { Request, Response } from 'express';

import { sendCreated, sendSuccess } from '../../../utils/api-response.js';
import { asyncHandler } from '../../../utils/async-handler.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { authService, AuthService } from '../services/auth.service.js';
import type { LoginInput, RegisterUserInput } from '../types/auth.types.js';

export class AuthController {
  constructor(private readonly service: AuthService) {}

  login = asyncHandler(async (request: Request, response: Response) => {
    const result = await this.service.login(request.body as LoginInput);

    return sendSuccess(response, result, {
      message: 'Login successful.',
    });
  });

  register = asyncHandler(async (request: Request, response: Response) => {
    const authUser = request.authUser;
    const internalApiKey = request.header('x-internal-api-key');

    const result = await this.service.registerUser(request.body as RegisterUserInput, {
      ...(authUser ? { authUser } : {}),
      ...(internalApiKey ? { internalApiKey } : {}),
    });

    return sendCreated(response, result, {
      message: 'User account created successfully.',
    });
  });

  getCurrentUser = asyncHandler(async (request: Request, response: Response) => {
    if (!request.authUser) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
    }

    const result = await this.service.getCurrentUser(request.authUser.id);

    return sendSuccess(response, result, {
      message: 'Current user profile fetched successfully.',
    });
  });
}

export const authController = new AuthController(authService);
