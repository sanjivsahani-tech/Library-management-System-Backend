import type { FilterQuery } from 'mongoose';

import { NotificationModel } from '../models/notification.model.js';
import type {
  CreateNotificationRecordInput,
  Notification,
  NotificationDocument,
  NotificationListFilters,
} from '../types/notification.types.js';

export class NotificationRepository {
  async create(
    payload: CreateNotificationRecordInput,
  ): Promise<NotificationDocument> {
    return NotificationModel.create(payload);
  }

  async findById(notificationId: string): Promise<NotificationDocument | null> {
    return NotificationModel.findById(notificationId).exec() as Promise<NotificationDocument | null>;
  }

  async list(
    filters: NotificationListFilters,
  ): Promise<{ items: NotificationDocument[]; totalItems: number }> {
    const query = this.buildListQuery(filters);
    const skip = (filters.page - 1) * filters.limit;
    const sortDirection = filters.sortOrder === 'asc' ? 1 : -1;

    const [items, totalItems] = await Promise.all([
      NotificationModel.find(query)
        .sort({ [filters.sortBy]: sortDirection, _id: 1 })
        .skip(skip)
        .limit(filters.limit)
        .exec() as Promise<NotificationDocument[]>,
      NotificationModel.countDocuments(query).exec(),
    ]);

    return { items, totalItems };
  }

  private buildListQuery(
    filters: NotificationListFilters,
  ): FilterQuery<Notification> {
    const query: FilterQuery<Notification> = {};

    if (filters.type) {
      query.type = filters.type;
    }

    if (filters.channel) {
      query.channel = filters.channel;
    }

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.memberId) {
      query.memberId = filters.memberId;
    }

    if (filters.userId) {
      query.userId = filters.userId;
    }

    return query;
  }
}

export const notificationRepository = new NotificationRepository();
