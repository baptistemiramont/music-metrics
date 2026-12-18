import { getUserFromField } from "../database";
import {
  endLookupsQuotaWait,
  getVersionIdsToLookUp,
  getVersionMergeJob,
  resetMergeAtStart,
  stopLookups,
  storeIsrcLookups,
  waitLookupsForQuota,
} from "../database/queries/versionMerge";
import { QuotaExceededError } from "./apis/queueHttpClient";
import { requestSource } from "./apis/requestSource";
import { SpotifyAPI } from "./apis/spotifyApi";
import { isAnyImportRunning } from "./importers/importer";
import { isrcOf } from "./isrc";
import { logger } from "./logger";
import { wait } from "./retry";

// A single request to Spotify
const BATCH_SIZE = 50;
// 6000 versions an hour, far from the quota that the lookups of the fork
// they come from ran into at one request a version
const BETWEEN_BATCHES_MS = 30 * 1000;
const WAIT_MS = 60 * 1000;
const IDLE_MS = 10 * 60 * 1000;
const RESUME_MARGIN_MS = 5 * 1000;

// Asks Spotify for the ISRC of a batch of versions stored without one, and
// returns how long to wait before the next batch
async function lookUpBatch() {
  const job = await getVersionMergeJob();
  if (!job || job.stoppedReason || isAnyImportRunning()) {
    return WAIT_MS;
  }
  // A restart forgets the quota in memory, the job still knows it
  const quotaOver = (job.quotaUntil?.getTime() ?? 0) + RESUME_MARGIN_MS;
  if (quotaOver > Date.now()) {
    return quotaOver - Date.now();
  }
  const ids = await getVersionIdsToLookUp(BATCH_SIZE);
  if (ids.length === 0) {
    return IDLE_MS;
  }
  const user = await getUserFromField("_id", job.startedBy, false);
  if (!user) {
    await stopLookups("user-missing");
    return WAIT_MS;
  }

  try {
    const tracks = await new SpotifyAPI(user._id.toString()).getSeveralTracks(
      ids,
    );
    await storeIsrcLookups(
      ids.map((versionId, index) => ({
        versionId,
        isrc: isrcOf(tracks[index]) ?? null,
      })),
    );
    if (job.quotaUntil) {
      await endLookupsQuotaWait();
    }
    logger.info(`[isrc] looked up ${ids.length} versions on Spotify`);
    return BETWEEN_BATCHES_MS;
  } catch (error) {
    if (!(error instanceof QuotaExceededError)) {
      throw error;
    }
    await waitLookupsForQuota(error.retryAt);
    logger.warn(
      `[isrc] lookups paused until ${error.retryAt.toISOString()}, when the Spotify quota for /${error.bucket} resets`,
    );
    return error.retryAt.getTime() - Date.now() + RESUME_MARGIN_MS;
  }
}

// Runs for good, and only sends requests once an admin started the lookups.
// What is left is read from the database, so a restart continues where the
// last run stopped.
export const isrcLookupLoop = () =>
  requestSource.run("isrc", lookUpBatchesForever);

async function lookUpBatchesForever() {
  await resetMergeAtStart().catch(logger.error);
  while (true) {
    let waitMs = IDLE_MS;
    try {
      waitMs = await lookUpBatch();
    } catch (error) {
      logger.warn(
        `[isrc] lookups paused: ${error instanceof Error ? error.message : error}`,
      );
    }
    await wait(Math.max(waitMs, 0));
  }
}
