/**
 * Shared report "traction" helpers (used by the React board and by tests / server).
 * Upvote counts live on each public complaint as `upvoteCount`.
 */

export const SORT_ORDERS = ['trending', 'mostUpvoted', 'newest', 'oldest'];

// Hacker-News style gravity: how fast older reports lose trending rank.
const TRENDING_GRAVITY = 1.5;
const TRENDING_OFFSET_HOURS = 2;

export function normalizeUpvoteCount(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0;
}

function createdMs(item) {
  const raw = item?.createdAt;
  if (raw instanceof Date) {
    const ms = raw.getTime();
    return Number.isNaN(ms) ? 0 : ms;
  }
  return typeof raw === 'number' ? raw : 0;
}

/** Upvotes decayed by age, so fresh reports with traction rise above stale ones. */
export function trendingScore(item, nowMs = Date.now()) {
  const votes = normalizeUpvoteCount(item?.upvoteCount);
  const ageHours = Math.max(0, (nowMs - createdMs(item)) / 3_600_000);
  return votes / Math.pow(ageHours + TRENDING_OFFSET_HOURS, TRENDING_GRAVITY);
}

/**
 * Returns a NEW array sorted by the requested order. Ties always fall back to
 * newest-first so ordering is stable and deterministic.
 */
export function sortComplaintsByTraction(
  complaints,
  order = 'trending',
  nowMs = Date.now()
) {
  const list = [...complaints];
  const byNewest = (a, b) => createdMs(b) - createdMs(a);

  switch (order) {
    case 'oldest':
      return list.sort((a, b) => createdMs(a) - createdMs(b));
    case 'newest':
      return list.sort(byNewest);
    case 'mostUpvoted':
      return list.sort(
        (a, b) =>
          normalizeUpvoteCount(b.upvoteCount) -
            normalizeUpvoteCount(a.upvoteCount) || byNewest(a, b)
      );
    case 'trending':
    default:
      return list.sort(
        (a, b) =>
          trendingScore(b, nowMs) - trendingScore(a, nowMs) || byNewest(a, b)
      );
  }
}
