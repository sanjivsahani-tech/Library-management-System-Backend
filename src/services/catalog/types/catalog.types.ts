import type { HydratedDocument, Types } from 'mongoose';

export const CATEGORY_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export const BOOK_STATUSES = ['ACTIVE', 'INACTIVE', 'ARCHIVED'] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;
export const CATEGORY_SORT_FIELDS = ['createdAt', 'updatedAt', 'name', 'sortOrder'] as const;
export const BOOK_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'title',
  'publishedYear',
  'availableCopies',
  'totalCopies',
] as const;
export const BOOK_AVAILABILITY_FILTERS = ['available', 'unavailable'] as const;

export type CategoryStatus = (typeof CATEGORY_STATUSES)[number];
export type BookStatus = (typeof BOOK_STATUSES)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];
export type CategorySortField = (typeof CATEGORY_SORT_FIELDS)[number];
export type BookSortField = (typeof BOOK_SORT_FIELDS)[number];
export type BookAvailabilityFilter = (typeof BOOK_AVAILABILITY_FILTERS)[number];

export type Category = {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description?: string | null;
  status: CategoryStatus;
  sortOrder: number;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type Book = {
  _id: Types.ObjectId;
  title: string;
  subtitle?: string | null;
  isbn?: string | null;
  authors: string[];
  categoryIds: Types.ObjectId[];
  description?: string | null;
  publisher?: string | null;
  publishedYear?: number | null;
  language?: string | null;
  shelfLocation?: string | null;
  tags: string[];
  totalCopies: number;
  availableCopies: number;
  status: BookStatus;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type CategoryDocument = HydratedDocument<Category>;
export type BookDocument = HydratedDocument<Book>;

export type CreateCategoryInput = {
  name: string;
  slug: string;
  description?: string;
  status?: CategoryStatus;
  sortOrder?: number;
};

export type UpdateCategoryInput = Partial<CreateCategoryInput>;

export type CategoryListFilters = {
  page: number;
  limit: number;
  search?: string;
  status?: CategoryStatus;
  sortBy: CategorySortField;
  sortOrder: SortOrder;
};

export type CreateBookInput = {
  title: string;
  subtitle?: string;
  isbn?: string;
  authors: string[];
  categoryIds?: string[];
  description?: string;
  publisher?: string;
  publishedYear?: number;
  language?: string;
  shelfLocation?: string;
  tags?: string[];
  totalCopies: number;
  availableCopies?: number;
  status?: BookStatus;
};

export type UpdateBookInput = Partial<CreateBookInput>;

export type BookListFilters = {
  page: number;
  limit: number;
  search?: string;
  categoryId?: string;
  author?: string;
  availability?: BookAvailabilityFilter;
  status?: BookStatus;
  sortBy: BookSortField;
  sortOrder: SortOrder;
};

export type CategoryResponse = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  status: CategoryStatus;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

export type BookResponse = {
  id: string;
  title: string;
  subtitle?: string | null;
  isbn?: string | null;
  authors: string[];
  categories: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  description?: string | null;
  publisher?: string | null;
  publishedYear?: number | null;
  language?: string | null;
  shelfLocation?: string | null;
  tags: string[];
  totalCopies: number;
  availableCopies: number;
  unavailableCopies: number;
  isAvailable: boolean;
  status: BookStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type PaginatedCategories = {
  items: CategoryResponse[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
};

export type PaginatedBooks = {
  items: BookResponse[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
};
