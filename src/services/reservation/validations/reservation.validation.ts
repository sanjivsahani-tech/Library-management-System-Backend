import { z } from 'zod';

import {
  RESERVATION_SORT_FIELDS,
  RESERVATION_STATUSES,
  SORT_ORDERS,
} from '../types/reservation.types.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, 'Invalid MongoDB ObjectId.');

export const createReservationBodySchema = z.object({
  memberId: objectIdSchema,
  bookId: objectIdSchema,
  notes: z.string().trim().max(500).optional(),
});

export const reservationIdParamsSchema = z.object({
  reservationId: objectIdSchema,
});

export const cancelReservationBodySchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const listReservationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  memberId: objectIdSchema.optional(),
  bookId: objectIdSchema.optional(),
  status: z.enum(RESERVATION_STATUSES).optional(),
  sortBy: z.enum(RESERVATION_SORT_FIELDS).default('requestedAt'),
  sortOrder: z.enum(SORT_ORDERS).default('desc'),
});
