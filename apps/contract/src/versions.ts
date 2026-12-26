import type { Instant, WaitReason } from "./common.ts";
import type { SpotifyImage } from "./items.ts";

export type IsrcLookupState =
  | "not-started"
  | "running"
  | "paused"
  | "user-missing";

// What a merge changed
export type MergeResult = { versionsMerged: number; listensMoved: number };

export type VersionMergeStatus = {
  lookups: {
    state: IsrcLookupState;
    quotaUntil?: Instant;
    // What the lookups wait for until quotaUntil
    waitReason?: WaitReason;
    // Versions Spotify gave an ISRC for, without one, and still to look up
    found: number;
    none: number;
    remaining: number;
  };
  merging: boolean;
  lastMerge?: MergeResult & { at: Instant };
};

export type VersionSummary = {
  id: string;
  name: string;
  artist: string;
  album: string;
  albumImages: SpotifyImage[];
  listens: number;
};

export type VersionMergePlan = {
  groups: {
    isrc: string;
    primary: VersionSummary;
    versions: VersionSummary[];
  }[];
  versionsToMerge: number;
  listensToMove: number;
  isrcsToStore: number;
};
