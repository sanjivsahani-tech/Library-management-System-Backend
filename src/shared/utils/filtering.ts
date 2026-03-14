export type DateRangeInput = {
  from?: Date;
  to?: Date;
};

export function pickDefined<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as Partial<T>;
}

export function buildDateRangeFilter(
  field: string,
  range: DateRangeInput,
): Record<string, unknown> {
  const filter: Record<string, unknown> = {};
  const dateRange: Record<string, Date> = {};

  if (range.from) {
    dateRange.$gte = range.from;
  }

  if (range.to) {
    dateRange.$lte = range.to;
  }

  if (Object.keys(dateRange).length > 0) {
    filter[field] = dateRange;
  }

  return filter;
}

export function mergeFilters(
  ...filters: Array<Record<string, unknown> | undefined>
): Record<string, unknown> {
  return Object.assign({}, ...filters.filter(Boolean));
}

export function buildEqualityFilter<T extends Record<string, unknown>>(
  source: T,
  allowedKeys: ReadonlyArray<keyof T>,
): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  for (const key of allowedKeys) {
    const value = source[key];

    if (value === undefined) {
      continue;
    }

    filter[String(key)] = Array.isArray(value) ? { $in: value } : value;
  }

  return filter;
}
