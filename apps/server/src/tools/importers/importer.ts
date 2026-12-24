import { readdir, rm } from "fs/promises";
import { join, resolve } from "path";

import { Types } from "mongoose";

import { getUserFromField } from "../../database";
import {
  createImporterState,
  deleteUserImporterStates,
  fixRunningImportsAtStart,
  getImporterState,
  getImporterStatesKeepingFiles,
  getRunningImporterStates,
  getUserImporterState,
  pauseImporterState,
  setImporterStateStatus,
} from "../../database/queries/importer";
import { User } from "../../database/schemas/user";
import { requestSource } from "../apis/requestSource";
import { MusicMetricsError } from "../errors/error";
import { logger } from "../logger";
import { Metrics } from "../metrics";
import { notifyImportEnded } from "../notifications/notify";
import { clearCache } from "./cache";
import { FullPrivacyImporter } from "./full_privacy";
import { ImportPausedError } from "./pause";
import { PrivacyImporter } from "./privacy";
import {
  HistoryImporter,
  ImporterState,
  ImporterStateFromType,
  ImporterStateType,
  isResumable,
} from "./types";

const importers: {
  [typ in ImporterStateType]: (user: User) => HistoryImporter<typ>;
} = {
  privacy: (user: User) => new PrivacyImporter(user),
  "full-privacy": (user: User) => new FullPrivacyImporter(user),
} as const;

const userImporters: { [userId: string]: HistoryImporter<any> } = {};

// By their state, for their account to pause them until their run ends.
const runningImports: { [stateId: string]: HistoryImporter<any> } = {};

// An import would go on storing their listens and files.
const accountsBeingDeleted = new Set<string>();

export function canUserImport(userId: string) {
  return !(userId in userImporters) && !accountsBeingDeleted.has(userId);
}

class ImportRunningError extends MusicMetricsError {
  type = "CONFLICT" as const;
  code = "IMPORT_RUNNING";
}

class ImportNotRunningError extends MusicMetricsError {
  type = "CONFLICT" as const;
  code = "IMPORT_NOT_RUNNING";
}

// Paused at once for its account, the import stops at its next element or
// request to Spotify, and keeps its files for the resume.
export async function pauseImport(stateId: string) {
  const running = runningImports[stateId];
  if (!running) {
    throw new ImportNotRunningError();
  }
  running.pause();
  await pauseImporterState(stateId);
}

// Runs the deletion of an account, refused while it imports, and keeps it
// from starting an import until the deletion ends.
export async function withoutImports<T>(
  userId: string,
  deletion: () => Promise<T>,
) {
  if (userId in userImporters) {
    throw new ImportRunningError();
  }
  accountsBeingDeleted.add(userId);
  try {
    return await deletion();
  } finally {
    accountsBeingDeleted.delete(userId);
  }
}

// The ISRC lookups give way to imports, which need the quota more
export function isAnyImportRunning() {
  return Object.keys(userImporters).length > 0;
}
// A failed or paused import, once it has stopped.
export async function cleanupImport(existingStateId: string) {
  const importState = await getImporterState(existingStateId);
  if (!importState) {
    return;
  }
  const { type, status } = importState;
  if (!isResumable(status)) {
    return;
  }
  if (existingStateId in runningImports) {
    throw new ImportRunningError();
  }
  await setImporterStateStatus(existingStateId, "failure-removed");
  const instanceClass = importers[type];
  if (!instanceClass) {
    return;
  }
  const user = await getUserFromField("_id", importState.user, false);
  if (!user) {
    return;
  }
  const instance = instanceClass(user);
  try {
    await instance.cleanup(importState.metadata);
  } catch {
    // nothing
  }
}

export const removeFiles = (files: string[]) =>
  Promise.all(files.map((file) => rm(file, { force: true })));

// The files of these imports, whatever their status: those removed already,
// once imported or cleaned up, are left out.
export const removeImportFiles = (states: ImporterState[]) =>
  removeFiles(states.flatMap((state) => state.metadata ?? []));

// With the account they belong to: their files hold its Spotify history.
export async function deleteImportsOf(userId: string) {
  await removeImportFiles(await getUserImporterState(userId));
  await deleteUserImporterStates(userId);
}

export async function runImporter<T extends ImporterStateType>(
  existingStateId: string | null,
  name: T,
  userId: string,
  requiredInitData: ImporterStateFromType<T>["metadata"],
  initDone: (success: boolean) => void,
) {
  let started = false;
  try {
    await requestSource.run("imports", () =>
      importHistory(
        existingStateId,
        name,
        userId,
        requiredInitData,
        (success) => {
          started = success;
          initDone(success);
        },
      ),
    );
  } finally {
    // Sent for a new import, its files are named by no state until it starts:
    // refused, nothing would find them again. A retry keeps those of the
    // failed import.
    if (!existingStateId && !started) {
      await removeFiles(requiredInitData);
    }
  }
}

// Whether the import started or was refused, as soon as it is known: the
// import goes on after. An error before that rejects it, to be answered.
export const startImporter = <T extends ImporterStateType>(
  existingStateId: string | null,
  name: T,
  userId: string,
  requiredInitData: ImporterStateFromType<T>["metadata"],
) =>
  new Promise<boolean>((resolveStart, reject) => {
    let answered = false;
    runImporter(existingStateId, name, userId, requiredInitData, (started) => {
      answered = true;
      resolveStart(started);
    }).catch((error) => (answered ? logger.error(error) : reject(error)));
  });

async function importHistory<T extends ImporterStateType>(
  existingStateId: string | null,
  name: T,
  userId: string,
  requiredInitData: ImporterStateFromType<T>["metadata"],
  initDone: (success: boolean) => void,
) {
  const user = await getUserFromField("_id", new Types.ObjectId(userId), true);
  if (!user) {
    logger.error(`User with id ${userId} was not found`);
    Metrics.importsTotal
      .labels({ status: "failure", user: userId, type: name })
      .inc();
    return initDone(false);
  }
  const importerClass = importers[name];
  if (!importerClass) {
    logger.error(`${name} importer was not found`);
    Metrics.importsTotal
      .labels({ status: "failure", user: userId, type: name })
      .inc();
    return initDone(false);
  }
  if (!user.accessToken || !user.refreshToken) {
    logger.error(`User ${user.username} has no accessToken or no refreshToken`);
    Metrics.importsTotal
      .labels({ status: "failure", user: userId, type: name })
      .inc();
    return initDone(false);
  }
  const instance = importerClass(user) as unknown as HistoryImporter<T>;
  if (!canUserImport(userId)) {
    return initDone(false);
  }
  userImporters[userId] = instance;
  clearCache(userId);
  let existingState: ImporterStateFromType<T> | null = null;
  let started = false;
  let ended: "success" | "failure" | null = null;
  try {
    if (existingStateId) {
      existingState = (await getImporterState<T>(existingStateId)) ?? null;
    }
    const initedMetadata = await instance.init(existingState, requiredInitData);
    if (!initedMetadata) {
      if (existingState) {
        await cleanupImport(existingState._id.toString());
      }
      return initDone(false);
    }
    if (existingState) {
      await setImporterStateStatus(existingState._id.toString(), "progress");
    }
    if (!existingState) {
      const data = {
        type: name,
        current: 0,
        total: initedMetadata.total,
        metadata: requiredInitData,
        status: "progress",
      } as ImporterStateFromType<T>;
      existingState = (await createImporterState(
        userId,
        data,
      )) as any as ImporterStateFromType<T>;
    }
    started = true;
    runningImports[existingState._id.toString()] = instance;
    initDone(true);
    await instance.run(existingState._id.toString());
    delete runningImports[existingState._id.toString()];
    await instance.cleanup(requiredInitData);
    await setImporterStateStatus(existingState._id.toString(), "success");
    Metrics.importsTotal
      .labels({ status: "success", user: userId, type: name })
      .inc();
    ended = "success";
  } catch (e) {
    if (e instanceof ImportPausedError) {
      if (existingState) {
        await pauseImporterState(existingState._id.toString());
      }
      logger.info("The import was paused by its account");
      return;
    }
    if (existingState) {
      await setImporterStateStatus(existingState._id.toString(), "failure");
      Metrics.importsTotal
        .labels({ status: "failure", user: userId, type: name })
        .inc();
    }
    // Before it started, its sending still waits for an answer, which it
    // would never get if the error stopped here.
    if (!started) {
      throw e;
    }
    logger.error(e);
    ended = "failure";
    logger.error(
      "This import failed, but metadata is kept so that you can retry it later in the settings",
    );
  } finally {
    // Also on an init failure, which would otherwise block any new import
    // until the server restarts.
    clearCache(userId);
    delete userImporters[userId];
    if (existingState) {
      delete runningImports[existingState._id.toString()];
    }
    // Once the account can import again, as the notification of a failure
    // tells it to
    if (ended) {
      await notifyImportEnded(user, ended);
    }
  }
}

// Nobody waits for the answer of an import resumed by the server: refused, as
// when its files are gone, it is notified as a failure.
async function resumeInterrupted(state: ImporterState) {
  let started = false;
  try {
    await runImporter(
      state._id.toString(),
      state.type,
      state.user.toString(),
      state.metadata,
      (success) => {
        started = success;
      },
    );
  } finally {
    const user = started
      ? null
      : await getUserFromField("_id", state.user, false);
    if (user) {
      await notifyImportEnded(user, "failure");
    }
  }
}

// An import interrupted by a restart resumes where it stopped, as a retry from
// the settings would. If its files cannot be read again, it is cleaned up as
// from the settings. Failing later, it stays failed and retryable there. A
// paused import stays paused.
export async function resumeImportsAtStart() {
  const interrupted = await getRunningImporterStates();
  await fixRunningImportsAtStart();
  for (const state of interrupted) {
    logger.info(
      `Resuming the ${state.type} import interrupted by the restart (${state.current}/${state.total})`,
    );
    resumeInterrupted(state).catch(logger.error);
  }
}

// Where the files sent for an import wait until it is done with them.
export const importFilesFolder = "/tmp/imports/";

// Left by an import that earlier versions refused, or by a restart in the
// middle of a sending: only the imports to resume or retry keep their files.
// Before the server listens, since a file being sent is named by no import.
export async function removeUnclaimedImportFiles(folder = importFilesFolder) {
  const claimed = new Set(
    (await getImporterStatesKeepingFiles())
      .flatMap((state) => state.metadata ?? [])
      .map((file) => resolve(file)),
  );
  const unclaimed = (await readdir(folder, { withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => join(folder, entry.name))
    .filter((file) => !claimed.has(resolve(file)));
  await removeFiles(unclaimed);
  if (unclaimed.length > 0) {
    logger.info(`Files that no import needs removed: ${unclaimed.length}`);
  }
}
