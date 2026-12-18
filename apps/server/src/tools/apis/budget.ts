export const DAY_MS = 24 * 60 * 60 * 1000;

// The request budget of the instance (ADR 0003): the requests to Spotify it
// may send over the last 24 hours, every source counted
export const DEFAULT_REQUEST_BUDGET = 4500;
// Once used up, the imports and the ISRC lookups wait until this many
// requests are free again: an import stores its songs every batch of
// requests, and a few free ones would be spent without moving on
export const BUDGET_RESUME_ROOM = 250;
export const MIN_REQUEST_BUDGET = 2 * BUDGET_RESUME_ROOM;

// The sources the budget holds back, never the recording of the listens nor
// the pages
export const BACKGROUND_SOURCES = ["imports", "isrc"] as const;

// The part of what the other sources leave of the budget that the imports
// and the ISRC lookups spread over the day: the requests of the day stay
// under the budget without a burst
const BACKGROUND_SHARE = 0.9;

// How the requests of the last 24 hours stand against the budget
export interface BudgetUsage {
  budget: number;
  used: number;
  // Those of the imports and the ISRC lookups
  background: number;
  // When enough requests leave the 24 hours to resume, null while there is
  // room enough
  freedAt: Date | null;
}

// The requests the imports and the ISRC lookups spread over the day, out of
// what the recording of the listens, the logins and the pages leave of the
// budget
export const backgroundShareOf = ({ budget, used, background }: BudgetUsage) =>
  BACKGROUND_SHARE * (budget - (used - background));
