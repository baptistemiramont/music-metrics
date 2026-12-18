import { Types } from "mongoose";

import { WaitReason } from "../apis/heldBack";

export interface HistoryImporter<T extends ImporterStateType> {
  init: (
    existingState: ImporterStateFromType<T> | null,
    requiredData: ImporterStateFromType<T>["metadata"],
  ) => Promise<{ total: number } | null>;
  run: (id: string) => Promise<boolean>;
  // Stops the run, which keeps its place in the files for the resume.
  pause: () => void;
  cleanup: (
    requiredData: ImporterStateFromType<T>["metadata"],
  ) => Promise<void>;
}

export type ImporterStateStatus =
  | "progress"
  | "paused"
  | "success"
  | "failure"
  | "failure-removed";

// What a run has to look up on Spotify, from where it started or resumed, and
// what it has looked up: the versions of the extended streaming history, the
// songs of the account data.
// Failed or paused: its files are kept to resume it, until it is cleaned up.
export const isResumable = (status: ImporterStateStatus) =>
  status === "failure" || status === "paused";

export interface ImportLookups {
  done: number;
  total: number;
}

export interface BaseImporterState {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  type: string;
  current: number;
  total: number;
  status: ImporterStateStatus;
  lookups?: ImportLookups;
  // While the import waits for the Spotify quota to reset, or for the request
  // budget to have room again.
  quotaWaitUntil?: Date;
  waitReason?: WaitReason;
}
// From the first listen of the files to the end of the minute of their last.
export interface ImportPeriod {
  start: Date;
  end: Date;
}

export interface PrivacyImporterState extends BaseImporterState {
  type: "privacy";
  metadata: string[];
  // Of the account data, which the extended history then leaves out: the
  // search of the account data may find another release of a track than the
  // one the extended history names, whose listens would be counted twice.
  period?: ImportPeriod;
}

export interface FullPrivacyImporterState extends BaseImporterState {
  type: "full-privacy";
  metadata: string[];
}

export type ImporterState = PrivacyImporterState | FullPrivacyImporterState;
export type ImporterStateType = ImporterState["type"];

export type ImporterStateFromType<T extends ImporterStateType> = Extract<
  ImporterState,
  { type: T }
>;
