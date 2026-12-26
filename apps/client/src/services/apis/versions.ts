import {
  MergeResult,
  VersionMergePlan,
  VersionMergeStatus,
} from "@music-metrics/contract";
import { get, post } from "./http";

export const versionsApi = {
  getVersionMergeStatus: () => get<VersionMergeStatus>("/versions/merge"),
  getVersionMergePlan: () => get<VersionMergePlan>("/versions/merge/plan"),
  startIsrcLookups: () => post("/versions/merge/lookups/start"),
  pauseIsrcLookups: () => post("/versions/merge/lookups/pause"),
  // The groups as the plan showed them, primary version apart
  mergeVersions: (
    groups: { isrc: string; primaryId: string; versionIds: string[] }[],
  ) => post<MergeResult>("/versions/merge", { groups }),
};
