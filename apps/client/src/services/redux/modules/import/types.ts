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
}

export enum ImporterStateType {
  privacy = "privacy",
  fullPrivacy = "full-privacy",
}

export interface BaseImporterState {
  _id: string;
  createdAt: string;
  user: string;
  type: string;
  current: number;
  total: number;
  status: ImporterStateStatus;
  lookups?: ImportLookups;
  // While the import waits for the Spotify quota to reset, or for the request
  // budget to have room again.
  quotaWaitUntil?: string;
  waitReason?: "quota" | "budget";
}

export interface PrivacyImporterState extends BaseImporterState {
  type: ImporterStateType.privacy;
  metadata: string[];
}

export type ImporterState = PrivacyImporterState;
