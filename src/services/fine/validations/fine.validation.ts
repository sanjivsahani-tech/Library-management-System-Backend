import { z } from 'zod';

import {
  FINE_SORT_FIELDS,
  FINE_STATUSES,
  PAYMENT_METHODS,
  SORT_ORDERS,
} from '../types/fine.types.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, 'Invalid MongoDB ObjectId.');

export const fineIdParamsSchema = z.object({
  fineId: objectIdSchema,
});

export const memberIdParamsSchema = z.object({
  memberId: objectIdSchema,
});

export const transactionIdParamsSchema = z.object({
  transactionId: objectIdSchema,
});

export const calculateFineBodySchema = z.object({
  ratePerDay: z.coerce.number().positive().max(1000).optional(),
  referenceDate: z.coerce.date().optional(),
});

export const createFineBodySchema = z.object({
  ratePerDay: z.coerce.number().positive().max(1000).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const markFineAsPaidBodySchema = z.object({
  amount: z.coerce.number().positive(),
  paidAt: z.coerce.date().optional(),
  paymentMethod: z.enum(PAYMENT_METHODS),
  reference: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const listFinesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  memberId: objectIdSchema.optional(),
  transactionId: objectIdSchema.optional(),
  status: z.enum(FINE_STATUSES).optional(),
  sortBy: z.enum(FINE_SORT_FIELDS).default('createdAt'),
  sortOrder: z.enum(SORT_ORDERS).default('desc'),
});
