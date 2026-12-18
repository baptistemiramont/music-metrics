import { getBudgetUsage } from "../../database/queries/spotifyRequests";
import { BudgetUsage, DAY_MS, backgroundShareOf } from "./budget";
import { HeldBackError } from "./heldBack";

// How often a long wait reads the budget again: the requests of the other
// sources that leave the 24 hours shorten it
const RECHECK_MS = 60 * 1000;

// The budget is used up: the imports and the ISRC lookups wait for it as they
// wait for the quota, and resume once requests left the 24 hours
export class BudgetUsedUpError extends HeldBackError {
  constructor(retryAt: Date) {
    super(
      `The request budget is used up, the imports and the ISRC lookups wait until ${retryAt.toISOString()}`,
      {
        reason: "budget",
        retryAt,
        resumesWhen: "when the request budget has room again",
      },
    );
  }
}

interface Clock {
  now: () => number;
  sleep: (ms: number) => Promise<unknown>;
}

const realClock: Clock = {
  now: Date.now,
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

// Before each request of the imports and the ISRC lookups: their requests
// leave one turn apart, the day divided by their share of the budget, in the
// order they asked for it. Throws BudgetUsedUpError once the budget is used
// up, and the reason of the stop, a paused import's, within a minute.
export function createBackgroundTurn(
  readUsage: () => Promise<BudgetUsage>,
  clock: Clock = realClock,
) {
  let lastTurn = -Infinity;
  return async (stop?: AbortSignal) => {
    while (true) {
      const usage = await readUsage();
      if (usage.used >= usage.budget) {
        throw new BudgetUsedUpError(
          usage.freedAt ?? new Date(clock.now() + RECHECK_MS),
        );
      }
      const due = lastTurn + DAY_MS / backgroundShareOf(usage);
      const now = clock.now();
      // No wait between the check and the update: two jobs never both go
      if (now >= due) {
        lastTurn = now;
        return;
      }
      await clock.sleep(Math.min(due - now, RECHECK_MS));
      stop?.throwIfAborted();
    }
  };
}

// Shared by the imports and the ISRC lookups: the budget is the instance's
export const backgroundTurn = createBackgroundTurn(() => getBudgetUsage());
