import { SpotifyImage } from "../types";
import { get, post } from "./http";

export type IsrcLookupState =
  | "not-started"
  | "running"
  | "paused"
  | "user-missing";

export type VersionMergeStatus = {
  lookups: {
    state: IsrcLookupState;
    quotaUntil?: string;
    // What the lookups wait for until quotaUntil
    waitReason?: "quota" | "budget";
    // Versions Spotify gave an ISRC for, without one, and still to look up
    found: number;
    none: number;
    remaining: number;
  };
  merging: boolean;
  lastMerge?: { at: string; versionsMerged: number; listensMoved: number };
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

export const versionsApi = {
  getVersionMergeStatus: () => get<VersionMergeStatus>("/versions/merge"),
  getVersionMergePlan: () => get<VersionMergePlan>("/versions/merge/plan"),
  startIsrcLookups: () => post("/versions/merge/lookups/start"),
  pauseIsrcLookups: () => post("/versions/merge/lookups/pause"),
  // The groups as the plan showed them, primary version apart
  mergeVersions: (
    groups: { isrc: string; primaryId: string; versionIds: string[] }[],
  ) =>
    post<{ versionsMerged: number; listensMoved: number }>("/versions/merge", {
      groups,
    }),
};
