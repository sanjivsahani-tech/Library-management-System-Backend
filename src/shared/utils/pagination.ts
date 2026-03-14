export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;

export type PaginationInput = {
  page?: number;
  limit?: number;
  maxLimit?: number;
};

export type PaginationOptions = {
  page: number;
  limit: number;
  skip: number;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export function normalizePagination(
  input: PaginationInput = {},
): PaginationOptions {
  const page =
    typeof input.page === 'number' && input.page > 0
      ? Math.floor(input.page)
      : DEFAULT_PAGE;
  const maxLimit = input.maxLimit ?? MAX_LIMIT;
  const rawLimit =
    typeof input.limit === 'number' && input.limit > 0
      ? Math.floor(input.limit)
      : DEFAULT_LIMIT;
  const limit = Math.min(rawLimit, maxLimit);

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function buildPaginationMeta(
  totalItems: number,
  pagination: Pick<PaginationOptions, 'page' | 'limit'>,
): PaginationMeta {
  const totalPages =
    totalItems === 0 ? 0 : Math.ceil(totalItems / pagination.limit);

  return {
    page: pagination.page,
    limit: pagination.limit,
    totalItems,
    totalPages,
    hasNextPage: totalPages > pagination.page,
    hasPreviousPage: pagination.page > 1 && totalPages > 0,
  };
}

export function buildPaginatedResult<T>(
  items: T[],
  totalItems: number,
  pagination: Pick<PaginationOptions, 'page' | 'limit'>,
) {
  return {
    items,
    pagination: buildPaginationMeta(totalItems, pagination),
  };
}
