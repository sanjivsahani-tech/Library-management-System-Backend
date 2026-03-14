import { z } from 'zod';

import {
  BOOK_AVAILABILITY_FILTERS,
  BOOK_SORT_FIELDS,
  BOOK_STATUSES,
  CATEGORY_SORT_FIELDS,
  CATEGORY_STATUSES,
  SORT_ORDERS,
} from '../types/catalog.types.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, 'Invalid MongoDB ObjectId.');

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Slug must use lowercase letters, numbers, and hyphens.',
  );

const isbnSchema = z
  .string()
  .trim()
  .min(10)
  .max(32)
  .regex(/^[A-Z0-9-]+$/i, 'ISBN may only contain letters, numbers, and hyphens.')
  .transform((value: string) => value.toUpperCase());

const authorArraySchema = z
  .array(z.string().trim().min(2).max(80))
  .min(1, 'At least one author is required.')
  .max(10)
  .transform((authors: string[]) => Array.from(new Set(authors)));

const tagsSchema = z
  .array(z.string().trim().min(1).max(40))
  .max(20)
  .transform((tags: string[]) =>
    Array.from(new Set(tags.map((tag) => tag.toLowerCase()))),
  )
  .optional();

const categoryIdsSchema = z
  .array(objectIdSchema)
  .max(20)
  .transform((categoryIds: string[]) => Array.from(new Set(categoryIds)))
  .optional();

export const createCategoryBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
  description: z.string().trim().max(300).optional(),
  status: z.enum(CATEGORY_STATUSES).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const updateCategoryBodySchema = createCategoryBodySchema
  .partial()
  .refine((value: Record<string, unknown>) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided to update a category.',
  });

export const categoryIdParamsSchema = z.object({
  categoryId: objectIdSchema,
});

export const listCategoriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().min(1).max(100).optional(),
  status: z.enum(CATEGORY_STATUSES).optional(),
  sortBy: z.enum(CATEGORY_SORT_FIELDS).default('sortOrder'),
  sortOrder: z.enum(SORT_ORDERS).default('asc'),
});

export const createBookBodySchema = z
  .object({
    title: z.string().trim().min(2).max(180),
    subtitle: z.string().trim().max(180).optional(),
    isbn: isbnSchema.optional(),
    authors: authorArraySchema,
    categoryIds: categoryIdsSchema,
    description: z.string().trim().max(2000).optional(),
    publisher: z.string().trim().max(120).optional(),
    publishedYear: z.coerce.number().int().min(1000).max(9999).optional(),
    language: z.string().trim().max(40).optional(),
    shelfLocation: z.string().trim().max(60).optional(),
    tags: tagsSchema,
    totalCopies: z.coerce.number().int().min(0),
    availableCopies: z.coerce.number().int().min(0).optional(),
    status: z.enum(BOOK_STATUSES).optional(),
  })
  .refine(
    (value) =>
      value.availableCopies === undefined || value.availableCopies <= value.totalCopies,
    {
      message: 'availableCopies cannot be greater than totalCopies.',
      path: ['availableCopies'],
    },
  );

export const updateBookBodySchema = z
  .object({
    title: z.string().trim().min(2).max(180).optional(),
    subtitle: z.string().trim().max(180).optional(),
    isbn: isbnSchema.optional(),
    authors: authorArraySchema.optional(),
    categoryIds: categoryIdsSchema,
    description: z.string().trim().max(2000).optional(),
    publisher: z.string().trim().max(120).optional(),
    publishedYear: z.coerce.number().int().min(1000).max(9999).optional(),
    language: z.string().trim().max(40).optional(),
    shelfLocation: z.string().trim().max(60).optional(),
    tags: tagsSchema,
    totalCopies: z.coerce.number().int().min(0).optional(),
    availableCopies: z.coerce.number().int().min(0).optional(),
    status: z.enum(BOOK_STATUSES).optional(),
  })
  .refine((value: Record<string, unknown>) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided to update a book.',
  })
  .refine(
    (value) => {
      if (
        typeof value.totalCopies === 'number' &&
        typeof value.availableCopies === 'number'
      ) {
        return value.availableCopies <= value.totalCopies;
      }

      return true;
    },
    {
      message: 'availableCopies cannot be greater than totalCopies.',
      path: ['availableCopies'],
    },
  );

export const bookIdParamsSchema = z.object({
  bookId: objectIdSchema,
});

export const listBooksQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().min(1).max(120).optional(),
  categoryId: objectIdSchema.optional(),
  author: z.string().trim().min(2).max(80).optional(),
  availability: z.enum(BOOK_AVAILABILITY_FILTERS).optional(),
  status: z.enum(BOOK_STATUSES).optional(),
  sortBy: z.enum(BOOK_SORT_FIELDS).default('createdAt'),
  sortOrder: z.enum(SORT_ORDERS).default('desc'),
});
