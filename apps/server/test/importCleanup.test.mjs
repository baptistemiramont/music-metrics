import assert from "node:assert/strict";
import { access, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

describe("the cleanup of an import", { skip: withoutDatabase }, () => {
  const { Types, UserModel } = queries ?? {};
  const { cleanupImport, createImporterState, getImporterState } =
    queries ?? {};

  let directory;
  before(async () => {
    directory = await mkdtemp(join(tmpdir(), "music-metrics-cleanup-"));
  });
  after(() => rm(directory, { recursive: true }));

  // An import of the account data of an account of its own, in this status,
  // with its files on the disk.
  const importIn = async (status) => {
    const user = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default" },
    });
    const files = ["StreamingHistory0.json", "YourLibrary.json"].map((name) =>
      join(directory, `${user._id}-${name}`),
    );
    await Promise.all(files.map((file) => writeFile(file, "[]")));
    const state = await createImporterState(user._id.toString(), {
      type: "privacy",
      current: 0,
      total: 0,
      metadata: files,
      status,
    });
    return { stateId: state._id.toString(), files };
  };

  const onDisk = (files) =>
    Promise.all(
      files.map((file) =>
        access(file).then(
          () => true,
          () => false,
        ),
      ),
    );

  it("removes the files of a failed import", async () => {
    const { stateId, files } = await importIn("failure");

    await cleanupImport(stateId);

    assert.deepEqual(await onDisk(files), [false, false]);
    assert.equal((await getImporterState(stateId)).status, "failure-removed");
  });

  it("keeps the files of an import still running", async () => {
    const { stateId, files } = await importIn("progress");

    await cleanupImport(stateId);

    assert.deepEqual(await onDisk(files), [true, true]);
    assert.equal((await getImporterState(stateId)).status, "progress");
  });
});
