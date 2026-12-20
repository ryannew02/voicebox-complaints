export type SortOrder = 'trending' | 'mostUpvoted' | 'newest' | 'oldest';
export const SORT_ORDERS: readonly SortOrder[];
export function normalizeUpvoteCount(value: unknown): number;
export function trendingScore(
  item: { upvoteCount?: number; createdAt?: Date | number | null },
  nowMs?: number
): number;
export function sortComplaintsByTraction<
  T extends { upvoteCount?: number; createdAt?: Date | number | null },
>(complaints: readonly T[], order?: SortOrder, nowMs?: number): T[];
