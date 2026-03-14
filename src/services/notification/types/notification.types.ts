import type { HydratedDocument, Types } from 'mongoose';

export const NOTIFICATION_TYPES = [
  'DUE_REMINDER',
  'OVERDUE_ALERT',
  'RESERVATION_AVAILABLE',
  'GENERIC',
] as const;
export const NOTIFICATION_CHANNELS = ['EMAIL', 'SMS', 'IN_APP'] as const;
export const NOTIFICATION_STATUSES = [
  'PENDING',
  'QUEUED',
  'SENT',
  'FAILED',
  'CANCELLED',
] as const;
export const NOTIFICATION_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'scheduledFor',
  'sentAt',
] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];
export type NotificationSortField = (typeof NOTIFICATION_SORT_FIELDS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

export type NotificationRecipient = {
  email?: string | null;
  phone?: string | null;
  displayName?: string | null;
};

export type Notification = {
  _id: Types.ObjectId;
  notificationCode: string;
  type: NotificationType;
  channel: NotificationChannel;
  status: NotificationStatus;
  userId?: Types.ObjectId | null;
  memberId?: Types.ObjectId | null;
  recipient: NotificationRecipient;
  subject?: string | null;
  message: string;
  payload?: Record<string, unknown> | null;
  scheduledFor: Date;
  sentAt?: Date | null;
  provider?: string | null;
  providerMessageId?: string | null;
  failureReason?: string | null;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type NotificationDocument = HydratedDocument<Notification>;

export type CreateNotificationInput = {
  type: NotificationType;
  channel: NotificationChannel;
  userId?: string;
  memberId?: string;
  recipient: NotificationRecipient;
  subject?: string;
  message: string;
  payload?: Record<string, unknown>;
  scheduledFor?: Date;
};

export type NotificationListFilters = {
  page: number;
  limit: number;
  type?: NotificationType;
  channel?: NotificationChannel;
  status?: NotificationStatus;
  memberId?: string;
  userId?: string;
  sortBy: NotificationSortField;
  sortOrder: SortOrder;
};

export type CreateNotificationRecordInput = {
  notificationCode: string;
  type: NotificationType;
  channel: NotificationChannel;
  status: NotificationStatus;
  userId?: Types.ObjectId | null;
  memberId?: Types.ObjectId | null;
  recipient: NotificationRecipient;
  subject?: string | null;
  message: string;
  payload?: Record<string, unknown> | null;
  scheduledFor: Date;
  retryCount: number;
};

export type NotificationResponse = {
  id: string;
  notificationCode: string;
  type: NotificationType;
  channel: NotificationChannel;
  status: NotificationStatus;
  userId?: string | null;
  memberId?: string | null;
  recipient: NotificationRecipient;
  subject?: string | null;
  message: string;
  payload?: Record<string, unknown> | null;
  scheduledFor: Date;
  sentAt?: Date | null;
  provider?: string | null;
  providerMessageId?: string | null;
  failureReason?: string | null;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type PaginatedNotifications = {
  items: NotificationResponse[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
};
