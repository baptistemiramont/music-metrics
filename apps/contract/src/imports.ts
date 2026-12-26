import type { Instant, WaitReason } from "./common.ts";

export type ImporterStateStatus =
  | "progress"
  | "paused"
  | "success"
  | "failure"
  | "failure-removed";

// What a run has to look up on Spotify, from where it started or resumed, and
// what it has looked up: the songs of the account data.
export interface ImportLookups {
  done: number;
  total: number;
}

// What the imports left to ask Spotify for: the details of versions, and the
// images of artists.
export interface AwaitedDetails {
  versions: number;
  artists: number;
  // Those of the account that count, and those of them whose version has its
  // details
  listens: { total: number; completed: number };
  // When the version asked for next was last listened to
  reachedAt?: Instant;
  // While Spotify can be asked for no version, or for no artist once only
  // artists are left
  wait?: { until: Instant; reason: WaitReason };
}

export interface ImporterState {
  _id: string;
  createdAt: Instant;
  user: string;
  type: "privacy" | "full-privacy";
  // The paths of its files
  metadata: string[];
  current: number;
  total: number;
  status: ImporterStateStatus;
  lookups?: ImportLookups;
  // While the import waits for the Spotify quota to reset, or for the request
  // budget to have room again.
  quotaWaitUntil?: Instant;
  waitReason?: WaitReason;
}

export interface ImportStarted {
  code: "IMPORT_STARTED";
}
