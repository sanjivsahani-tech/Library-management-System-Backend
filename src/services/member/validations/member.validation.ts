import { z } from 'zod';

import {
  MEMBER_SORT_FIELDS,
  MEMBER_STATUSES,
  MEMBERSHIP_TYPES,
  SORT_ORDERS,
} from '../types/member.types.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, 'Invalid MongoDB ObjectId.');

const memberCodeSchema = z
  .string()
  .trim()
  .min(4, 'Member code must be at least 4 characters long.')
  .max(40, 'Member code must not exceed 40 characters.')
  .regex(
    /^[A-Z0-9-]+$/i,
    'Member code may only contain letters, numbers, and hyphens.',
  )
  .transform((value: string) => value.toUpperCase());

const addressSchema = z
  .object({
    line1: z.string().trim().max(120).optional(),
    line2: z.string().trim().max(120).optional(),
    city: z.string().trim().max(60).optional(),
    state: z.string().trim().max(60).optional(),
    postalCode: z.string().trim().max(20).optional(),
    country: z.string().trim().max(60).optional(),
  })
  .refine((value: Record<string, unknown>) => Object.keys(value).length > 0, {
    message: 'Address must contain at least one field when provided.',
  })
  .optional();

export const createMemberBodySchema = z.object({
  userId: objectIdSchema.optional(),
  memberCode: memberCodeSchema.optional(),
  firstName: z.string().trim().min(2).max(50),
  lastName: z.string().trim().min(2).max(50),
  email: z
    .string()
    .trim()
    .email()
    .max(120)
    .transform((value: string) => value.toLowerCase()),
  phone: z.string().trim().min(7).max(20).optional(),
  address: addressSchema,
  membershipType: z.enum(MEMBERSHIP_TYPES).optional(),
  status: z.enum(MEMBER_STATUSES).optional(),
  joinedAt: z.coerce.date().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const updateMemberBodySchema = createMemberBodySchema
  .partial()
  .refine((value: Record<string, unknown>) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided to update a member.',
  });

export const memberIdParamsSchema = z.object({
  memberId: objectIdSchema,
});

export const listMembersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().min(1).max(100).optional(),
  status: z.enum(MEMBER_STATUSES).optional(),
  membershipType: z.enum(MEMBERSHIP_TYPES).optional(),
  sortBy: z.enum(MEMBER_SORT_FIELDS).default('createdAt'),
  sortOrder: z.enum(SORT_ORDERS).default('desc'),
});

export const updateMemberStatusBodySchema = z.object({
  status: z.enum(MEMBER_STATUSES),
});
