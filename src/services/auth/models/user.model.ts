import { model, Schema } from 'mongoose';

import {
  USER_ROLES,
  USER_STATUSES,
  type User,
  type UserDocument,
} from '../types/auth.types.js';

const userSchema = new Schema<User, Record<string, never>, UserDocument>(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    roles: {
      type: [String],
      required: true,
      default: ['LIBRARIAN'],
      enum: USER_ROLES,
    },
    status: {
      type: String,
      required: true,
      default: 'ACTIVE',
      enum: USER_STATUSES,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    collection: 'users',
    timestamps: true,
    versionKey: false,
  },
);

userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isDeleted: false,
    },
  },
);

export const UserModel = model<User>('User', userSchema);
