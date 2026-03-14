import { z } from 'zod';

import {
  SORT_ORDERS,
  TRANSACTION_SORT_FIELDS,
  TRANSACTION_STATUSES,
} from '../types/circulation.types.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, 'Invalid MongoDB ObjectId.');

export const issueBookBodySchema = z
  .object({
    memberId: objectIdSchema,
    bookId: objectIdSchema,
    dueDate: z.coerce.date().optional(),
    loanDays: z.coerce.number().int().min(1).max(60).optional(),
    notes: z.string().trim().max(500).optional(),
    maxRenewals: z.coerce.number().int().min(0).max(10).optional(),
  })
  .refine(
    (value) => !(value.dueDate && value.loanDays),
    {
      message: 'Provide either dueDate or loanDays, not both.',
      path: ['dueDate'],
    },
  );

export const transactionIdParamsSchema = z.object({
  transactionId: objectIdSchema,
});

export const returnBookBodySchema = z.object({
  returnDate: z.coerce.date().optional(),
});

export const renewBookBodySchema = z
  .object({
    dueDate: z.coerce.date().optional(),
    extendDays: z.coerce.number().int().min(1).max(30).optional(),
  })
  .refine(
    (value) => !(value.dueDate && value.extendDays),
    {
      message: 'Provide either dueDate or extendDays, not both.',
      path: ['dueDate'],
    },
  );

export const listTransactionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  memberId: objectIdSchema.optional(),
  bookId: objectIdSchema.optional(),
  status: z.enum(TRANSACTION_STATUSES).optional(),
  sortBy: z.enum(TRANSACTION_SORT_FIELDS).default('createdAt'),
  sortOrder: z.enum(SORT_ORDERS).default('desc'),
});

export const listOverdueTransactionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  memberId: objectIdSchema.optional(),
  bookId: objectIdSchema.optional(),
  sortBy: z.enum(TRANSACTION_SORT_FIELDS).default('dueDate'),
  sortOrder: z.enum(SORT_ORDERS).default('asc'),
});
