import {
  AwaitedDetails,
  ImporterState,
  ImportStarted,
} from "@music-metrics/contract";
import { Response, Router } from "express";
import multer from "multer";
import { z } from "zod";

import {
  countAwaited,
  countCompletedListens,
  getReachedAt,
} from "../database/queries/awaitedDetails";
import {
  getImporterState,
  getUserImporterState,
} from "../database/queries/importer";
import { answer } from "../tools/answer";
import { getDetailsWait } from "../tools/detailLookups";
import {
  MalformedError,
  MusicMetricsError,
  NotFoundError,
} from "../tools/errors/error";
import {
  canUserImport,
  cleanupImport,
  importFilesFolder,
  pauseImport,
  removeFiles,
  startImporter,
} from "../tools/importers/importer";
import { ImporterStateType, isResumable } from "../tools/importers/types";
import {
  AlreadyImportingError,
  logged,
  notAlreadyImporting,
  validate,
} from "../tools/middleware";
import { LoggedRequest } from "../tools/types";

export const router = Router();

class ImportInitFailedError extends MusicMetricsError {
  type = "MALFORMED" as const;
  code = "IMPORT_INIT_FAILED";
}

// An import its data does not start is refused as malformed, one that fails
// before it starts has already thrown, as unexpected.
// One of the imports of this account.
const ownImportState = async (id: string, user: LoggedRequest["user"]) => {
  const importState = await getImporterState<ImporterStateType>(id);
  if (!importState || importState.user.toString() !== user._id.toString()) {
    throw new NotFoundError();
  }
  return importState;
};

const answerStart = (res: Response, started: boolean) => {
  if (!started) {
    throw new ImportInitFailedError();
  }
  answer<ImportStarted>(res)({ code: "IMPORT_STARTED" });
};

// Both exports at once: ten years of history take more than 50 files
const MAX_FILES = 200;

const upload = multer({
  dest: importFilesFolder,
  limits: {
    files: MAX_FILES,
    fileSize: 1024 * 1024 * 20, // 20 mo
  },
});

router.post(
  "/import/privacy",
  logged,
  notAlreadyImporting,
  upload.array("imports", MAX_FILES),
  async (req, res) => {
    const { files, user } = req as LoggedRequest;

    if (!files) {
      throw new MalformedError();
    }
    const paths = (files as Express.Multer.File[]).map((f) => f.path);

    // Again once they are stored: an import may have started meanwhile.
    if (!canUserImport(user._id.toString())) {
      await removeFiles(paths);
      throw new AlreadyImportingError();
    }

    answerStart(
      res,
      await startImporter(null, "privacy", user._id.toString(), paths),
    );
  },
);

router.post(
  "/import/full-privacy",
  logged,
  notAlreadyImporting,
  upload.array("imports", MAX_FILES),
  async (req, res) => {
    const { files, user } = req as LoggedRequest;

    if (!files) {
      throw new MalformedError();
    }
    const paths = (files as Express.Multer.File[]).map((f) => f.path);

    // Again once they are stored: an import may have started meanwhile.
    if (!canUserImport(user._id.toString())) {
      await removeFiles(paths);
      throw new AlreadyImportingError();
    }

    answerStart(
      res,
      await startImporter(null, "full-privacy", user._id.toString(), paths),
    );
  },
);

const retrySchema = z.object({ existingStateId: z.string() });

router.post("/import/retry", logged, notAlreadyImporting, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { existingStateId } = validate(req.body, retrySchema);

  const importState = await ownImportState(existingStateId, user);
  // A failed import is retried, a paused one resumed.
  if (!isResumable(importState.status)) {
    throw new MalformedError();
  }

  answerStart(
    res,
    await startImporter(
      importState._id.toString(),
      importState.type,
      user._id.toString(),
      importState.metadata,
    ),
  );
});

const importIdSchema = z.object({ id: z.string() });

router.post("/import/pause/:id", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, importIdSchema);

  const importState = await ownImportState(id, user);
  await pauseImport(importState._id.toString());
  res.status(204).end();
});

router.delete("/import/clean/:id", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, importIdSchema);

  const importState = await ownImportState(id, user);
  await cleanupImport(importState._id.toString());
  res.status(204).end();
});

// What the imports left to ask Spotify for, whatever account they are from,
// and how many listens of this one have their details
router.get("/imports/awaited", logged, async (req, res) => {
  const { user } = req as LoggedRequest;

  const [awaited, listens, reachedAt] = await Promise.all([
    countAwaited(),
    countCompletedListens(user),
    getReachedAt(),
  ]);
  answer<AwaitedDetails>(res)({
    ...awaited,
    listens,
    reachedAt,
    wait: getDetailsWait(awaited.versions > 0 ? "versions" : "artists"),
  });
});

router.get("/imports", logged, async (req, res) => {
  const { user } = req as LoggedRequest;

  const state = await getUserImporterState(user._id.toString());
  answer<ImporterState[]>(res)(state);
});
