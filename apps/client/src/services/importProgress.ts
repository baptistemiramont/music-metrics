import type {
  ImporterState,
  ImporterStateStatus,
} from "./redux/modules/import/types";

const statusToString: Record<ImporterStateStatus, string> = {
  progress: "In progress",
  paused: "Paused",
  success: "Success",
  failure: "Failed",
  // Failed or paused before.
  "failure-removed": "Cleaned up",
};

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
  const share = unfinished.includes(status) ? `, ${importPercent(state)}%` : "";
  return `${statusToString[status]}${share} (${current}/${total})`;
}

// Where a running import is with Spotify, the end of a wait for the quota
// written by timeOf.
export function spotifyProgress(
  { status, lookups, quotaWaitUntil }: ImporterState,
  timeOf: (date: Date) => string,
) {
  if (status !== "progress") {
    return [];
  }
  const details: string[] = [];
  if (lookups && lookups.total > 0) {
    details.push(`Looked up on Spotify: ${lookups.done} of ${lookups.total}`);
  }
  if (quotaWaitUntil) {
    details.push(
      `Waiting for the Spotify quota until ${timeOf(new Date(quotaWaitUntil))}, then goes on by itself`,
    );
  }
  return details;
}
