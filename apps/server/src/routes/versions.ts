import {
  MergeResult,
  VersionMergePlan,
  VersionMergeStatus,
} from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  applyMergePlan,
  claimMerge,
  getLookupProgress,
  getMergePlan,
  getVersionMergeJob,
  pauseLookups,
  releaseMerge,
  startLookups,
} from "../database/queries/versionMerge";
import { answer } from "../tools/answer";
import { MusicMetricsError } from "../tools/errors/error";
import { longWriteDbLock } from "../tools/lock";
import { logger } from "../tools/logger";
import { admin, logged, validate } from "../tools/middleware";
import { LoggedRequest } from "../tools/types";

export const router = Router();

// Merging versions changes the statistics of every account: admins only.

router.get("/merge", logged, admin, async (_req, res) => {
  const [job, progress] = await Promise.all([
    getVersionMergeJob(),
    getLookupProgress(),
  ]);
  answer<VersionMergeStatus>(res)({
    lookups: {
      state: !job ? "not-started" : (job.stoppedReason ?? "running"),
      quotaUntil: job?.quotaUntil,
      waitReason: job?.waitReason,
      ...progress,
    },
    merging: job?.merging ?? false,
    lastMerge: job?.lastMerge,
  });
});

router.get("/merge/plan", logged, admin, async (_req, res) => {
  answer<VersionMergePlan>(res)(await getMergePlan());
});

router.post("/merge/lookups/start", logged, admin, async (req, res) => {
  const { user } = req as LoggedRequest;
  await startLookups(user._id);
  res.status(204).end();
});

// Stays paused, also after a restart, until an admin starts it again
router.post("/merge/lookups/pause", logged, admin, async (_req, res) => {
  await pauseLookups();
  res.status(204).end();
});

// The groups as the plan showed them
const mergeSchema = z.object({
  groups: z.array(
    z.object({
      isrc: z.string(),
      primaryId: z.string(),
      versionIds: z.array(z.string()),
    }),
  ),
});

class MergeRunningError extends MusicMetricsError {
  type = "CONFLICT" as const;
  code = "MERGE_RUNNING";
}

router.post("/merge", logged, admin, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { groups } = validate(req.body, mergeSchema);
  if (!(await claimMerge(user._id))) {
    throw new MergeRunningError();
  }
  // The polling waits for the merge instead of writing listens in its middle
  await longWriteDbLock.lock();
  try {
    const result = await applyMergePlan(groups);
    await releaseMerge({ at: new Date(), ...result });
    logger.info(
      `[isrc] merged ${result.versionsMerged} versions, ${result.listensMoved} listens moved`,
    );
    answer<MergeResult>(res)(result);
  } catch (error) {
    await releaseMerge();
    throw error;
  } finally {
    longWriteDbLock.unlock();
  }
});
