import type { Request, Response } from 'express';

import {
  sendCreated,
  sendSuccess,
} from '../../../utils/api-response.js';
import { asyncHandler } from '../../../utils/async-handler.js';
import {
  notificationService,
  type NotificationService,
} from '../services/notification.service.js';
import type {
  CreateNotificationInput,
  NotificationListFilters,
} from '../types/notification.types.js';

export class NotificationController {
  constructor(private readonly service: NotificationService) {}

  private getNotificationId(request: Request) {
    return (request.params as { notificationId: string }).notificationId;
  }

  createNotification = asyncHandler(async (request: Request, response: Response) => {
    const notification = await this.service.createNotification(
      request.body as CreateNotificationInput,
    );

    return sendCreated(response, notification, {
      message: 'Notification created successfully.',
    });
  });

  getNotificationById = asyncHandler(async (request: Request, response: Response) => {
    const notification = await this.service.getNotificationById(
      this.getNotificationId(request),
    );

    return sendSuccess(response, notification, {
      message: 'Notification fetched successfully.',
    });
  });

  listNotifications = asyncHandler(async (request: Request, response: Response) => {
    const notifications = await this.service.listNotifications(
      request.query as unknown as NotificationListFilters,
    );

    return sendSuccess(response, notifications, {
      message: 'Notifications fetched successfully.',
    });
  });
}

export const notificationController = new NotificationController(notificationService);
