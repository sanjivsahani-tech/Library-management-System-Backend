import { Schema, model } from 'mongoose';

import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_STATUSES,
  NOTIFICATION_TYPES,
  type Notification,
  type NotificationRecipient,
} from '../types/notification.types.js';

const recipientSchema = new Schema<NotificationRecipient>(
  {
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
      maxlength: 120,
    },
    phone: {
      type: String,
      trim: true,
      default: null,
      maxlength: 30,
    },
    displayName: {
      type: String,
      trim: true,
      default: null,
      maxlength: 120,
    },
  },
  {
    _id: false,
  },
);

const notificationSchema = new Schema<Notification>(
  {
    notificationCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    channel: {
      type: String,
      enum: NOTIFICATION_CHANNELS,
      required: true,
    },
    status: {
      type: String,
      enum: NOTIFICATION_STATUSES,
      default: 'PENDING',
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    memberId: {
      type: Schema.Types.ObjectId,
      ref: 'Member',
      default: null,
    },
    recipient: {
      type: recipientSchema,
      required: true,
    },
    subject: {
      type: String,
      trim: true,
      default: null,
      maxlength: 180,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    payload: {
      type: Schema.Types.Mixed,
      default: null,
    },
    scheduledFor: {
      type: Date,
      required: true,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    provider: {
      type: String,
      trim: true,
      default: null,
      maxlength: 80,
    },
    providerMessageId: {
      type: String,
      trim: true,
      default: null,
      maxlength: 120,
    },
    failureReason: {
      type: String,
      trim: true,
      default: null,
      maxlength: 300,
    },
    retryCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

notificationSchema.index({ notificationCode: 1 }, { unique: true });
notificationSchema.index({ status: 1, scheduledFor: 1 });
notificationSchema.index({ type: 1, createdAt: -1 });
notificationSchema.index({ memberId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, createdAt: -1 });

export const NotificationModel = model<Notification>(
  'Notification',
  notificationSchema,
);
