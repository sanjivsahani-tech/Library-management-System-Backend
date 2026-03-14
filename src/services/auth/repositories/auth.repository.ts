import type { FilterQuery, Types } from 'mongoose';

import { UserModel } from '../models/user.model.js';
import type { User, UserDocument, UserStatus } from '../types/auth.types.js';

type CreateUserPayload = {
  email: string;
  passwordHash: string;
  roles: User['roles'];
  status: UserStatus;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
};

export class AuthRepository {
  async countActiveUsers() {
    return UserModel.countDocuments({ isDeleted: false }).exec();
  }

  async findByEmailWithPassword(email: string) {
    return UserModel.findOne({ email, isDeleted: false })
      .select('+passwordHash')
      .exec();
  }

  async findById(userId: string | Types.ObjectId) {
    return UserModel.findOne({
      _id: userId,
      isDeleted: false,
    }).exec();
  }

  async findOne(filter: FilterQuery<UserDocument>) {
    return UserModel.findOne(filter).exec();
  }

  async createUser(payload: CreateUserPayload) {
    return UserModel.create(payload);
  }

  async updateLastLoginAt(userId: string | Types.ObjectId, timestamp: Date) {
    return UserModel.findByIdAndUpdate(
      userId,
      {
        $set: {
          lastLoginAt: timestamp,
          updatedAt: timestamp,
        },
      },
      {
        new: true,
      },
    ).exec();
  }
}

export const authRepository = new AuthRepository();
