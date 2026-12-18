import type {
  ImporterState,
  ImporterStateStatus,
} from "./redux/modules/import/types";
import { texts } from "./texts.ts";

// The share of the listens of its files an import has read, rounded down, and
// 100% only once it succeeded: its last listens read, it still stores them.
export function importPercent({ status, current, total }: ImporterState) {
  if (status === "success") {
    return 100;
  }
  return total > 0 ? Math.min(99, Math.floor((current / total) * 100)) : 0;
}

// Those that can still go on to the end.
const unfinished: ImporterStateStatus[] = ["progress", "paused", "failure"];

export function importStatus(state: ImporterState) {
  const { status, current, total } = state;
  const t = texts().imports;
  const share = unfinished.includes(status) ? importPercent(state) : undefined;
  return t.status(t.statuses[status], share, current, total);
}

// Where a running import is with Spotify, the end of a wait for the quota
// written by timeOf.
export function spotifyProgress(
  { status, lookups, quotaWaitUntil, waitReason }: ImporterState,
  timeOf: (date: Date) => string,
) {
  if (status !== "progress") {
    return [];
  }
  const t = texts().imports;
  const details: string[] = [];
  if (lookups && lookups.total > 0) {
    details.push(t.lookedUp(lookups.done, lookups.total));
  }
  if (quotaWaitUntil) {
    const until = timeOf(new Date(quotaWaitUntil));
    details.push(
      waitReason === "budget" ? t.budgetWait(until) : t.quotaWait(until),
    );
  }
  return details;
}
