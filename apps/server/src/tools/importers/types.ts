import { Types } from "mongoose";

export interface HistoryImporter<T extends ImporterStateType> {
  init: (
    existingState: ImporterStateFromType<T> | null,
    requiredData: ImporterStateFromType<T>["metadata"],
  ) => Promise<{ total: number } | null>;
  run: (id: string) => Promise<boolean>;
  cleanup: (
    requiredData: ImporterStateFromType<T>["metadata"],
  ) => Promise<void>;
}

export type ImporterStateStatus =
  | "progress"
  | "success"
  | "failure"
  | "failure-removed";

export interface BaseImporterState {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  type: string;
  current: number;
  total: number;
  status: ImporterStateStatus;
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
