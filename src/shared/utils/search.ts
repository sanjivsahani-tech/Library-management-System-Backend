export function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function normalizeSearchTerm(search?: string | null) {
  const normalizedSearch = search?.trim();

  return normalizedSearch ? normalizedSearch : undefined;
}

export function buildRegexSearchQuery(
  search: string | undefined,
  fields: string[],
): Record<string, unknown> {
  const normalizedSearch = normalizeSearchTerm(search);

  if (!normalizedSearch) {
    return {};
  }

  const expression = new RegExp(escapeRegex(normalizedSearch), 'i');

  return {
    $or: fields.map((field) => ({
      [field]: expression,
    })),
  };
}

export function buildTextSearchQuery(search: string | undefined) {
  const normalizedSearch = normalizeSearchTerm(search);

  if (!normalizedSearch) {
    return {};
  }

  return {
    $text: {
      $search: normalizedSearch,
    },
  };
}
