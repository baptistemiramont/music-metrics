import {
  ImporterStateStatus,
  ImportLookups,
  WaitReason,
} from "@music-metrics/contract";
import { Types } from "mongoose";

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

// Failed or paused: its files are kept to resume it, until it is cleaned up.
export const isResumable = (status: ImporterStateStatus) =>
  status === "failure" || status === "paused";

export interface BaseImporterState {
  _id: Types.ObjectId;
  createdAt: Date;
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

export interface PrivacyImporterState extends BaseImporterState {
  type: "privacy";
  metadata: string[];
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
