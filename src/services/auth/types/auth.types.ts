import type { HydratedDocument, Types } from 'mongoose';

export const USER_ROLES = ['ADMIN', 'LIBRARIAN', 'MEMBER'] as const;
export const STAFF_ROLES = ['ADMIN', 'LIBRARIAN'] as const;
export const USER_STATUSES = ['ACTIVE', 'LOCKED', 'DISABLED'] as const;

export type UserRole = (typeof USER_ROLES)[number];
export type StaffRole = (typeof STAFF_ROLES)[number];
export type UserStatus = (typeof USER_STATUSES)[number];

export type User = {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  roles: UserRole[];
  status: UserStatus;
  lastLoginAt?: Date | null;
  createdBy?: Types.ObjectId | null;
  updatedBy?: Types.ObjectId | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  deletedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
};

export type UserDocument = HydratedDocument<User>;

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterUserInput = {
  email: string;
  password: string;
  roles?: StaffRole[];
  status?: UserStatus;
};

export type AuthenticatedUser = {
  id: string;
  email: string;
  roles: UserRole[];
  status: UserStatus;
};

export type PublicUser = AuthenticatedUser & {
  lastLoginAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type LoginResult = {
  user: PublicUser;
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
};

export type JwtAccessTokenPayload = {
  sub: string;
  email: string;
  roles: UserRole[];
  type: 'access';
};

export type RegisterUserContext = {
  authUser?: AuthenticatedUser;
  internalApiKey?: string | null;
};
