export function parsePagination(
  searchParams,
  { defaultLimit = 10, maxLimit = 50 } = {},
) {
  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const rawLimit = Number.parseInt(
    searchParams.get("limit") || String(defaultLimit),
    10,
  );

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, maxLimit)
      : defaultLimit;

  return { page, limit, skip: (page - 1) * limit };
}

export function parseSort(
  searchParams,
  allowedFields,
  fallback = "-createdAt",
) {
  const rawSort = (searchParams.get("sort") || fallback).trim();
  const parts = rawSort
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const sortObj = {};
  for (const part of parts) {
    const desc = part.startsWith("-");
    const field = desc ? part.slice(1) : part;
    if (allowedFields.includes(field)) {
      sortObj[field] = desc ? -1 : 1;
    }
  }

  return Object.keys(sortObj).length > 0 ? sortObj : { createdAt: -1 };
}

export function escapeRegex(input) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
