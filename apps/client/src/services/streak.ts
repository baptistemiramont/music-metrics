// The days in a row that start each tier of a streak
const TIERS = [1, 7, 30, 100, 365, 1000];

// The tier of a streak of a day or more, from 1 to 6, and the days that start
// the next one, null at the last
export function streakTier(days: number) {
  return {
    tier: TIERS.filter((start) => start <= days).length,
    next: TIERS.find((start) => start > days) ?? null,
  };
}
