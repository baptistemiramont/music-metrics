import type {
  AwaitedDetails,
  ImporterState,
  ImporterStateStatus,
  WaitReason,
} from "@music-metrics/contract";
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

// An import started before the budget was set gives no reason: the quota.
function waitText(
  until: string,
  reason: WaitReason | undefined,
  timeOf: (date: Date) => string,
) {
  const t = texts().imports;
  const time = timeOf(new Date(until));
  return reason === "budget" ? t.budgetWait(time) : t.quotaWait(time);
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
    details.push(waitText(quotaWaitUntil, waitReason, timeOf));
  }
  return details;
}

// The share of the listens whose version has its details, rounded down, and
// 100% only once all of them have.
export function detailsPercent({ listens }: AwaitedDetails) {
  const { completed, total } = listens;
  return total > 0 ? Math.floor((completed / total) * 100) : 0;
}

// Where the details the imports left to ask Spotify for are, the dates
// written by monthOf and timeOf.
export function detailsProgress(
  awaited: AwaitedDetails,
  monthOf: (date: Date) => string,
  timeOf: (date: Date) => string,
) {
  const { versions, artists, listens, reachedAt, wait } = awaited;
  const t = texts().imports;
  const details = [t.detailsLeft(versions, artists)];
  if (listens.total > 0) {
    details.unshift(
      t.detailed(listens.completed, listens.total, detailsPercent(awaited)),
    );
  }
  if (reachedAt) {
    details.push(t.detailsReached(monthOf(new Date(reachedAt))));
  }
  if (wait) {
    details.push(waitText(wait.until, wait.reason, timeOf));
  }
  return details;
}
