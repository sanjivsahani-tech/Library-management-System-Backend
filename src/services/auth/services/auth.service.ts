import bcrypt from 'bcrypt';
import mongoose from 'mongoose';

import { env } from '../../../config/env.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { authRepository, AuthRepository } from '../repositories/auth.repository.js';
import {
  STAFF_ROLES,
  type AuthenticatedUser,
  type LoginInput,
  type LoginResult,
  type PublicUser,
  type RegisterUserContext,
  type RegisterUserInput,
  type StaffRole,
  type UserDocument,
} from '../types/auth.types.js';
import { generateAccessToken } from '../utils/jwt.util.js';

function isStaffRole(role: string): role is StaffRole {
  return STAFF_ROLES.includes(role as StaffRole);
}

function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user._id.toString(),
    email: user.email,
    roles: user.roles,
    status: user.status,
    lastLoginAt: user.lastLoginAt ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export class AuthService {
  constructor(private readonly repository: AuthRepository) {}

  async login(input: LoginInput): Promise<LoginResult> {
    const user = await this.repository.findByEmailWithPassword(input.email);

    if (!user || user.isDeleted) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    if (user.status === 'LOCKED') {
      throw new AppError(423, 'USER_LOCKED', 'User account is locked.');
    }

    if (user.status !== 'ACTIVE') {
      throw new AppError(403, 'USER_DISABLED', 'User account is not active.');
    }

    const hasStaffRole = user.roles.some((role) => isStaffRole(role));

    if (!hasStaffRole) {
      throw new AppError(
        403,
        'ROLE_NOT_ALLOWED',
        'Only admin and librarian accounts can log in here.',
      );
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const lastLoginAt = new Date();
    const updatedUser =
      (await this.repository.updateLastLoginAt(user._id, lastLoginAt)) ?? user;

    const accessToken = generateAccessToken({
      sub: updatedUser._id.toString(),
      email: updatedUser.email,
      roles: updatedUser.roles,
      type: 'access',
    });

    return {
      user: toPublicUser(updatedUser),
      accessToken,
      tokenType: 'Bearer',
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    };
  }

  async registerUser(
    input: RegisterUserInput,
    context: RegisterUserContext = {},
  ): Promise<PublicUser> {
    const activeUserCount = await this.repository.countActiveUsers();
    const isBootstrapRegistration = activeUserCount === 0;
    const isAdmin = context.authUser?.roles.includes('ADMIN') ?? false;
    const hasInternalAccess =
      Boolean(env.INTERNAL_API_KEY) && context.internalApiKey === env.INTERNAL_API_KEY;

    if (!isBootstrapRegistration && !isAdmin && !hasInternalAccess) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'User registration is restricted to admins or internal automation.',
      );
    }

    const resolvedRoles = input.roles ?? [isBootstrapRegistration ? 'ADMIN' : 'LIBRARIAN'];

    if (isBootstrapRegistration && !resolvedRoles.includes('ADMIN')) {
      throw new AppError(
        400,
        'BOOTSTRAP_ADMIN_REQUIRED',
        'The first registered user must include the ADMIN role.',
      );
    }

    const passwordHash = await bcrypt.hash(
      input.password,
      env.BCRYPT_SALT_ROUNDS,
    );

    const createdUser = await this.repository.createUser({
      email: input.email,
      passwordHash,
      roles: resolvedRoles,
      status: input.status ?? 'ACTIVE',
      ...(context.authUser
        ? {
            createdBy: new mongoose.Types.ObjectId(context.authUser.id),
            updatedBy: new mongoose.Types.ObjectId(context.authUser.id),
          }
        : {}),
    });

    return toPublicUser(createdUser);
  }

  async getCurrentUser(userId: string): Promise<AuthenticatedUser> {
    const user = await this.repository.findById(userId);

    if (!user || user.isDeleted) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User profile was not found.');
    }

    if (user.status !== 'ACTIVE') {
      throw new AppError(403, 'USER_DISABLED', 'User account is not active.');
    }

    return {
      id: user._id.toString(),
      email: user.email,
      roles: user.roles,
      status: user.status,
    };
  }
}

export const authService = new AuthService(authRepository);
