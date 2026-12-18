import { Response, Router } from "express";
import multer from "multer";
import { z } from "zod";

import {
  getImporterState,
  getUserImporterState,
} from "../database/queries/importer";
import {
  MalformedError,
  MusicMetricsError,
  NotFoundError,
} from "../tools/errors/error";
import {
  canUserImport,
  cleanupImport,
  importFilesFolder,
  removeFiles,
  startImporter,
} from "../tools/importers/importer";
import { ImporterStateType } from "../tools/importers/types";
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
const answerStart = (res: Response, started: boolean) => {
  if (!started) {
    throw new ImportInitFailedError();
  }
  res.status(200).send({ code: "IMPORT_STARTED" });
};

const upload = multer({
  dest: importFilesFolder,
  limits: {
    files: 50,
    fileSize: 1024 * 1024 * 20, // 20 mo
  },
});

router.post(
  "/import/privacy",
  logged,
  notAlreadyImporting,
  upload.array("imports", 50),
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
  upload.array("imports", 50),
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

  const importState =
    await getImporterState<ImporterStateType>(existingStateId);
  if (!importState || importState.user.toString() !== user._id.toString()) {
    throw new NotFoundError();
  }

  if (importState.status !== "failure") {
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

const cleanupImportSchema = z.object({ id: z.string() });

router.delete("/import/clean/:id", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, cleanupImportSchema);

  const importState = await getImporterState(id);
  if (!importState) {
    throw new NotFoundError();
  }
  if (importState.user.toString() !== user._id.toString()) {
    throw new NotFoundError();
  }
  await cleanupImport(importState._id.toString());
  res.status(204).end();
});

router.get("/imports", logged, async (req, res) => {
  const { user } = req as LoggedRequest;

  const state = await getUserImporterState(user._id.toString());
  res.status(200).send(state);
});
