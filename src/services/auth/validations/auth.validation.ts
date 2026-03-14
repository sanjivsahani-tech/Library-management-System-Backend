import { z } from 'zod';

import { STAFF_ROLES, USER_STATUSES } from '../types/auth.types.js';

const emailSchema = z
  .string()
  .trim()
  .email()
  .transform((value: string) => value.toLowerCase());

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(72, 'Password must not exceed 72 characters.')
  .regex(
    /^(?=.*[A-Za-z])(?=.*\d).+$/,
    'Password must contain at least one letter and one number.',
  );

export const loginBodySchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.'),
});

export const registerBodySchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  roles: z.array(z.enum(STAFF_ROLES)).min(1).max(2).optional(),
  status: z.enum(USER_STATUSES).optional(),
});
