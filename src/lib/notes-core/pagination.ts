/**
 * Pagination Utilities
 * Pure functions for pagination calculations
 */

/**
 * Calculate offset for SQL query
 */
export function calculateOffset(page: number, pageSize: number): number {
  return (page - 1) * pageSize;
}

/**
 * Build pagination metadata
 */
export function buildPaginationMetadata(
  page: number,
  pageSize: number,
  totalCount: number
): {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasMore: boolean;
} {
  const totalPages = totalCount > 0 ? Math.ceil(totalCount / pageSize) : 0;
  const hasMore = page < totalPages;

  return {
    page,
    pageSize,
    totalCount,
    totalPages,
    hasMore,
  };
}
