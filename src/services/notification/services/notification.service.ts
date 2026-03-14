import { randomUUID } from 'node:crypto';

import { Types } from 'mongoose';

import { AppError } from '../../../shared/errors/app-error.js';
import {
  notificationRepository,
  type NotificationRepository,
} from '../repositories/notification.repository.js';
import type {
  CreateNotificationInput,
  NotificationDocument,
  NotificationListFilters,
  NotificationResponse,
  PaginatedNotifications,
} from '../types/notification.types.js';

export class NotificationService {
  constructor(private readonly repository: NotificationRepository) {}

  async createNotification(
    payload: CreateNotificationInput,
  ): Promise<NotificationResponse> {
    if (!payload.recipient.email && !payload.recipient.phone) {
      throw new AppError(
        400,
        'INVALID_NOTIFICATION_RECIPIENT',
        'At least one recipient contact detail is required.',
      );
    }

    const notification = await this.repository.create({
      notificationCode: this.generateNotificationCode(),
      type: payload.type,
      channel: payload.channel,
      status: 'PENDING',
      userId: payload.userId ? new Types.ObjectId(payload.userId) : null,
      memberId: payload.memberId ? new Types.ObjectId(payload.memberId) : null,
      recipient: payload.recipient,
      subject: payload.subject ?? null,
      message: payload.message,
      payload: payload.payload ?? null,
      scheduledFor: payload.scheduledFor ?? new Date(),
      retryCount: 0,
    });

    return this.toResponse(notification);
  }

  async getNotificationById(notificationId: string): Promise<NotificationResponse> {
    const notification = await this.repository.findById(notificationId);

    if (!notification) {
      throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
    }

    return this.toResponse(notification);
  }

  async listNotifications(
    filters: NotificationListFilters,
  ): Promise<PaginatedNotifications> {
    const { items, totalItems } = await this.repository.list(filters);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / filters.limit);

    return {
      items: items.map((notification) => this.toResponse(notification)),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        totalItems,
        totalPages,
      },
    };
  }

  private toResponse(notification: NotificationDocument): NotificationResponse {
    return {
      id: notification._id.toString(),
      notificationCode: notification.notificationCode,
      type: notification.type,
      channel: notification.channel,
      status: notification.status,
      userId: notification.userId?.toString() ?? null,
      memberId: notification.memberId?.toString() ?? null,
      recipient: notification.recipient,
      subject: notification.subject ?? null,
      message: notification.message,
      payload: (notification.payload as Record<string, unknown> | null) ?? null,
      scheduledFor: notification.scheduledFor,
      sentAt: notification.sentAt ?? null,
      provider: notification.provider ?? null,
      providerMessageId: notification.providerMessageId ?? null,
      failureReason: notification.failureReason ?? null,
      retryCount: notification.retryCount,
      createdAt: notification.createdAt,
      updatedAt: notification.updatedAt,
    };
  }

  private generateNotificationCode() {
    return `NTF-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
  }
}

export const notificationService = new NotificationService(notificationRepository);
