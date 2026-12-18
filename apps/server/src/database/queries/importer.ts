import {
  ImporterState,
  ImporterStateFromType,
  ImporterStateStatus,
  ImporterStateType,
  ImportLookups,
  ImportPeriod,
  PrivacyImporterState,
} from "../../tools/importers/types";
import { WaitReason } from "../../tools/apis/heldBack";
import { ImporterStateModel } from "../Models";

export const createImporterState = (
  userId: string,
  state: Omit<ImporterState, "_id" | "user">,
) =>
  ImporterStateModel.create({ user: userId, ...state } as Omit<
    ImporterState,
    "_id" | "user"
  >);

export const setImporterStateStatus = (
  id: string,
  status: ImporterStateStatus,
) => ImporterStateModel.findByIdAndUpdate(id, { status });

// Unless it ended or failed meanwhile.
export const pauseImporterState = (id: string) =>
  ImporterStateModel.findOneAndUpdate(
    { _id: id, status: "progress" },
    { status: "paused" },
  );

export const getImporterState = <T extends ImporterStateType>(id: string) =>
  ImporterStateModel.findById<ImporterStateFromType<T>>(id);

export const setImporterStateCurrent = (id: string, current: number) =>
  ImporterStateModel.findByIdAndUpdate(id, { current });

export const setImporterStatePeriod = (id: string, period: ImportPeriod) =>
  ImporterStateModel.findByIdAndUpdate(id, { period });

export const setImporterStateLookups = (id: string, lookups: ImportLookups) =>
  ImporterStateModel.findByIdAndUpdate(id, { lookups });

export const setImporterStateWait = (
  id: string,
  until?: Date,
  reason?: WaitReason,
) =>
  ImporterStateModel.findByIdAndUpdate(
    id,
    until
      ? { quotaWaitUntil: until, waitReason: reason }
      : { $unset: { quotaWaitUntil: 1, waitReason: 1 } },
  );

// A failed import keeps its listens and may be retried. Once cleaned, its files
// are gone and the rest of its period would never be imported.
export const getAccountDataPeriods = async (userId: string) => {
  const states = await ImporterStateModel.find<PrivacyImporterState>({
    user: userId,
    type: "privacy",
    status: { $ne: "failure-removed" },
  });
  return {
    periods: states.flatMap((state) => (state.period ? [state.period] : [])),
    withoutPeriod: states.filter((state) => !state.period).length,
  };
};

export const getUserImporterState = async (userId: string) =>
  ImporterStateModel.find({ user: userId }).sort({ createdAt: -1 });

export const deleteUserImporterStates = (userId: string) =>
  ImporterStateModel.deleteMany({ user: userId });

// The imports to resume at start, to retry or to resume after a pause, which
// need their files.
export const getImporterStatesKeepingFiles = () =>
  ImporterStateModel.find<ImporterState>({
    status: { $in: ["progress", "paused", "failure"] },
  });

export const getRunningImporterStates = () =>
  ImporterStateModel.find<ImporterState>({ status: "progress" });

// The wait for the quota of an import interrupted then is over.
export const fixRunningImportsAtStart = () =>
  ImporterStateModel.updateMany(
    { status: "progress" },
    { status: "failure", $unset: { quotaWaitUntil: 1, waitReason: 1 } },
  );
