import assert from "node:assert/strict";
import { access, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { setTimeout } from "node:timers/promises";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

describe("the start of an import", { skip: withoutDatabase }, () => {
  const { Types, UserModel, canUserImport, startImporter } = queries ?? {};

  let directory;
  before(async () => {
    directory = await mkdtemp(join(tmpdir(), "music-metrics-start-"));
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

  const onDisk = (file) =>
    access(file).then(
      () => true,
      () => false,
    );

  // A file of the account data, with this content.
  const sentFile = async (content) => {
    const file = join(directory, `${new Types.ObjectId()}.json`);
    await writeFile(file, content);
    return file;
  };

  it(
    "is answered by an error when a retry fails before it starts",
    { timeout: 5000 },
    async () => {
      // An id that no state can be searched by, as when the database fails
      // before the import starts.
      await assert.rejects(
        startImporter("not an id", "privacy", await newAccount(), []),
      );
    },
  );

  it(
    "is answered by an error when an import fails before it starts, which removes its files",
    { timeout: 5000 },
    async () => {
      const file = await sentFile("[]");

      // An account that cannot be searched by its id, as when the database
      // fails before the import starts.
      await assert.rejects(startImporter(null, "privacy", "not an id", [file]));

      assert.equal(await onDisk(file), false);
    },
  );

  it(
    "is answered by a refusal when its files cannot be read",
    { timeout: 5000 },
    async () => {
      const file = await sentFile("not JSON");

      const started = await startImporter(null, "privacy", await newAccount(), [
        file,
      ]);

      assert.equal(started, false);
    },
  );

  it(
    "is answered as soon as the import reads its files",
    { timeout: 5000 },
    async () => {
      const userId = await newAccount();
      const file = await sentFile("[]");

      const started = await startImporter(null, "privacy", userId, [file]);

      assert.equal(started, true);
      // The import goes on after its start.
      while (!canUserImport(userId)) {
        await setTimeout(5);
      }
    },
  );
});
