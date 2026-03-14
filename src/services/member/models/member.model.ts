import { Schema, model } from 'mongoose';

import {
  MEMBER_STATUSES,
  MEMBERSHIP_TYPES,
  type Member,
  type MemberAddress,
} from '../types/member.types.js';

const memberAddressSchema = new Schema<MemberAddress>(
  {
    line1: { type: String, trim: true, maxlength: 120 },
    line2: { type: String, trim: true, maxlength: 120 },
    city: { type: String, trim: true, maxlength: 60 },
    state: { type: String, trim: true, maxlength: 60 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    country: { type: String, trim: true, maxlength: 60 },
  },
  {
    _id: false,
  },
);

const memberSchema = new Schema<Member>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    memberCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      trim: true,
      default: null,
      maxlength: 20,
    },
    address: {
      type: memberAddressSchema,
      default: null,
    },
    membershipType: {
      type: String,
      enum: MEMBERSHIP_TYPES,
      default: 'PUBLIC',
    },
    status: {
      type: String,
      enum: MEMBER_STATUSES,
      default: 'ACTIVE',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: null,
      maxlength: 500,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

memberSchema.index(
  { memberCode: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  },
);

memberSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  },
);

memberSchema.index({ status: 1, membershipType: 1, createdAt: -1 });
memberSchema.index({ firstName: 1, lastName: 1 });

export const MemberModel = model<Member>('Member', memberSchema);
