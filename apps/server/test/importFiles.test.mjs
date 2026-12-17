import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { access, mkdtemp, open, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { setTimeout } from "node:timers/promises";
import { promisify } from "node:util";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

const onDisk = (files) =>
  Promise.all(
    files.map((file) =>
      access(file).then(
        () => true,
        () => false,
      ),
    ),
  );

describe("the files of the imports", { skip: withoutDatabase }, () => {
  const { Types, UserModel } = queries ?? {};
  const { cleanupImport, createImporterState, deleteUser } = queries ?? {};
  const { getImporterState, getUserImporterState } = queries ?? {};
  const { longWriteDbLock, removeLeftImportFiles, runImporter } = queries ?? {};
  const { canUserImport, notAlreadyImporting } = queries ?? {};
  const { removeUnclaimedImportFiles } = queries ?? {};

  let directory;
  before(async () => {
    directory = await mkdtemp(join(tmpdir(), "music-metrics-cleanup-"));
  });
  after(() => rm(directory, { recursive: true }));

  // With the tokens an import needs.
  const newAccount = async () => {
    const user = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      accessToken: "access",
      refreshToken: "refresh",
      settings: { dateFormat: "default" },
    });
    return user._id.toString();
  };

  const newFiles = async (count, folder = directory) => {
    const files = Array.from({ length: count }, () =>
      join(folder, `${new Types.ObjectId()}.json`),
    );
    await Promise.all(files.map((file) => writeFile(file, "[]")));
    return files;
  };

  // An import of the account data of this account, in this status, with its
  // files on the disk unless they were removed already.
  const importOf = async (userId, status, { removed = false, folder } = {}) => {
    const files = await newFiles(2, folder);
    if (removed) {
      await Promise.all(files.map((file) => rm(file)));
    }
    const state = await createImporterState(userId, {
      type: "privacy",
      current: 0,
      total: 0,
      metadata: files,
      status,
    });
    return { stateId: state._id.toString(), files };
  };

  // Imports an empty account data for this account, and tells whether it
  // started once it did or was refused.
  const startImport = (userId, files) => {
    let started;
    const startedOrRefused = new Promise((resolve) => {
      started = resolve;
    });
    const running = runImporter(null, "privacy", userId, files, started);
    return { startedOrRefused, running };
  };

  describe("cleaned up", () => {
    it("are removed for a failed import", async () => {
      const { stateId, files } = await importOf(await newAccount(), "failure");

      await cleanupImport(stateId);

      assert.deepEqual(await onDisk(files), [false, false]);
      assert.equal((await getImporterState(stateId)).status, "failure-removed");
    });

    it("are kept for an import still running", async () => {
      const { stateId, files } = await importOf(await newAccount(), "progress");

      await cleanupImport(stateId);

      assert.deepEqual(await onDisk(files), [true, true]);
      assert.equal((await getImporterState(stateId)).status, "progress");
    });
  });

  describe("of an import that does not start", () => {
    it("are removed when they cannot be read", async () => {
      const userId = await newAccount();
      const [file] = await newFiles(1);
      await writeFile(file, "not JSON");

      const { startedOrRefused, running } = startImport(userId, [file]);
      assert.equal(await startedOrRefused, false);
      await running;

      assert.deepEqual(await onDisk([file]), [false]);
      assert.equal((await getUserImporterState(userId)).length, 0);
    });

    it(
      "are not stored while the account reads those of another",
      { timeout: 5000 },
      async () => {
        const userId = await newAccount();
        // Read by the other import until something is written to it.
        const pipe = join(directory, `${new Types.ObjectId()}.fifo`);
        await promisify(execFile)("mkfifo", [pipe]);
        const { running } = startImport(userId, [pipe]);

        let sent = false;
        try {
          while (canUserImport(userId)) {
            await setTimeout(5);
          }
          await assert.rejects(
            notAlreadyImporting(
              { user: { _id: new Types.ObjectId(userId) } },
              {},
              () => {
                sent = true;
              },
            ),
            { code: "ALREADY_IMPORTING" },
          );
        } finally {
          // Opened for reading too, it is written to even if nothing reads it.
          const writer = await open(pipe, "r+");
          await writer.write("not JSON");
          await writer.close();
          await running;
        }
        assert.equal(sent, false);
      },
    );

    it("are kept for a failed import whose retry does not start", async () => {
      const userId = await newAccount();
      const { stateId, files } = await importOf(userId, "failure");
      // Without the tokens of Spotify, which refuses any import.
      await UserModel.updateOne(
        { _id: userId },
        { $unset: { accessToken: 1, refreshToken: 1 } },
      );

      let started;
      await runImporter(stateId, "privacy", userId, files, (success) => {
        started = success;
      });

      assert.equal(started, false);
      assert.deepEqual(await onDisk(files), [true, true]);
      assert.equal((await getImporterState(stateId)).status, "failure");
    });
  });

  describe("of a deleted account", () => {
    it("are removed with its imports, whatever their status", async () => {
      const deleted = await newAccount();
      const imports = [
        await importOf(deleted, "failure"),
        await importOf(deleted, "failure-removed"),
        await importOf(deleted, "success", { removed: true }),
      ];
      const kept = await newAccount();
      const { files: keptFiles } = await importOf(kept, "failure");

      await deleteUser(deleted);

      assert.equal(await UserModel.findById(deleted), null);
      assert.deepEqual(
        await onDisk(imports.flatMap(({ files }) => files)),
        Array(6).fill(false),
      );
      assert.equal((await getUserImporterState(deleted)).length, 0);
      assert.deepEqual(await onDisk(keptFiles), [true, true]);
      assert.equal((await getUserImporterState(kept)).length, 1);
    });

    it("are not removed while the account imports, nor the account", async () => {
      const userId = await newAccount();
      const { startedOrRefused, running } = startImport(
        userId,
        await newFiles(1),
      );
      assert.equal(await startedOrRefused, true);

      await assert.rejects(deleteUser(userId), { code: "IMPORT_RUNNING" });

      await running;
      assert.notEqual(await UserModel.findById(userId), null);
    });

    it("cannot come from an import started while the account is deleted", async () => {
      const userId = await newAccount();
      const files = await newFiles(1);
      await longWriteDbLock.lock();
      const deletion = deleteUser(userId);

      const { startedOrRefused, running } = startImport(userId, files);
      const started = await startedOrRefused;
      await running;
      longWriteDbLock.unlock();
      await deletion;

      assert.equal(started, false);
      assert.deepEqual(await onDisk(files), [false]);
      assert.equal(await UserModel.findById(userId), null);
    });

    it(
      "let the other writes go on when they cannot be removed",
      { timeout: 5000 },
      async () => {
        const userId = await newAccount();
        // A folder where a file was expected, which is not removed.
        const folder = await mkdtemp(join(directory, "folder-"));
        await createImporterState(userId, {
          type: "privacy",
          current: 0,
          total: 0,
          metadata: [folder],
          status: "failure",
        });

        await assert.rejects(deleteUser(userId));

        await longWriteDbLock.lock();
        longWriteDbLock.unlock();
      },
    );
  });

  describe("left in the folder of the files sent", () => {
    it("are removed unless an import to resume or retry names them", async () => {
      const folder = await mkdtemp(join(directory, "sent-"));
      const userId = await newAccount();
      const imports = [
        await importOf(userId, "progress", { folder }),
        await importOf(userId, "failure", { folder }),
        await importOf(userId, "failure-removed", { folder }),
        await importOf(userId, "success", { folder }),
      ];
      const unclaimed = await newFiles(1, folder);

      await removeUnclaimedImportFiles(folder);

      assert.deepEqual(
        await Promise.all(imports.map(({ files }) => onDisk(files))),
        [
          [true, true],
          [true, true],
          [false, false],
          [false, false],
        ],
      );
      assert.deepEqual(await onDisk(unclaimed), [false]);
    });
  });

  describe("left by earlier versions", () => {
    it("are removed for the imports cleaned up and of the deleted accounts", async () => {
      const living = await newAccount();
      const failed = await importOf(living, "failure");
      const running = await importOf(living, "progress");
      const cleaned = await importOf(living, "failure-removed");
      const deleted = await newAccount();
      const ofDeleted = await importOf(deleted, "failure");
      await UserModel.deleteOne({ _id: deleted });
      // Without account nor files: written by no version, but read without
      // stopping the migration.
      const incomplete = await createImporterState(undefined, {
        type: "privacy",
        current: 0,
        total: 0,
        status: "failure",
      });

      await removeLeftImportFiles();

      assert.deepEqual(
        await Promise.all(
          [failed, running, cleaned, ofDeleted].map(({ files }) =>
            onDisk(files),
          ),
        ),
        [
          [true, true],
          [true, true],
          [false, false],
          [false, false],
        ],
      );
      assert.equal((await getUserImporterState(living)).length, 3);
      assert.equal((await getUserImporterState(deleted)).length, 0);
      assert.equal(await getImporterState(incomplete._id.toString()), null);
    });
  });
});
