import { Schema, Types } from "mongoose";

import { WAIT_REASONS, WaitReason } from "../../tools/apis/heldBack";

// What Spotify answered for a version stored without an ISRC, null when it
// gave none. Kept apart from the tracks until the merge: their ISRC is unique,
// and an ISRC on a track changes the song new listens count for.
export interface IsrcLookup {
  versionId: string;
  isrc: string | null;
  fetchedAt: Date;
}

export const IsrcLookupSchema = new Schema<IsrcLookup>({
  versionId: { type: String, required: true, unique: true },
  isrc: { type: String, default: null },
  fetchedAt: { type: Date, required: true },
});

export type VersionMergeStoppedReason =
  | "paused"
  | "user-missing"
  // Created by a merge before any admin started the lookups
  | "not-started";

export interface VersionMergeResult {
  at: Date;
  versionsMerged: number;
  listensMoved: number;
}

// A single document, created when an admin starts the ISRC lookups
export interface VersionMergeJob {
  key: "job";
  // The lookups ask Spotify with this admin's account
  startedBy: Types.ObjectId;
  quotaUntil?: Date;
  waitReason?: WaitReason;
  stoppedReason?: VersionMergeStoppedReason;
  merging: boolean;
  lastMerge?: VersionMergeResult;
}

export const VersionMergeJobSchema = new Schema<VersionMergeJob>({
  key: { type: String, default: "job", unique: true },
  startedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  quotaUntil: Date,
  waitReason: { type: String, enum: WAIT_REASONS },
  stoppedReason: {
    type: String,
    enum: ["paused", "user-missing", "not-started"],
  },
  merging: { type: Boolean, default: false },
  lastMerge: new Schema<VersionMergeResult>(
    { at: Date, versionsMerged: Number, listensMoved: Number },
    { _id: false },
  ),
});
