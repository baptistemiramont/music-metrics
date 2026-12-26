import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";
import { playsOf, spotifyVersionOf } from "./extendedHistory.mjs";

const queries = await importQueries();

describe(
  "an extended streaming history import paused by its account",
  { skip: withoutDatabase },
  () => {
    const { InfosModel, Types, UserModel } = queries ?? {};
    const { FullPrivacyImporter, createImporterState, getImporterState } =
      queries ?? {};

    let directory;
    let user;
    let files;
    let stateId;
    before(async () => {
      directory = await mkdtemp(join(tmpdir(), "music-metrics-import-"));
      user = await UserModel.create({
        username: "listener",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default" },
      });
      const plays = playsOf(["old-1", "old-2", "new-1"]);
      files = [join(directory, "old.json"), join(directory, "new.json")];
      await writeFile(files[0], JSON.stringify(plays.slice(0, 2)));
      await writeFile(files[1], JSON.stringify(plays.slice(2)));
      const state = await createImporterState(user._id.toString(), {
        type: "full-privacy",
        current: 0,
        total: plays.length,
        metadata: files,
        status: "progress",
      });
      stateId = state._id.toString();

      const importer = new FullPrivacyImporter(user);
      await importer.init(null, files);
      const running = importer.run(stateId);
      importer.pause();
      await assert.rejects(running, { name: "ImportPausedError" });
    });
    after(() => rm(directory, { recursive: true }));

    const storedIds = async () =>
      (await InfosModel.find({ owner: user._id })).map(({ id }) => id).sort();

    it("stops before its next file, the latest listens stored first", async () => {
      assert.deepEqual(await storedIds(), ["new-1"]);
      assert.equal((await getImporterState(stateId)).current, 1);
    });

    it("resumes, and stores every listen once", async () => {
      const resumed = new FullPrivacyImporter(user);
      await resumed.init(await getImporterState(stateId), files);
      await resumed.run(stateId);

      assert.deepEqual(await storedIds(), ["new-1", "old-1", "old-2"]);
      assert.equal((await getImporterState(stateId)).current, 3);
    });
  },
);

describe(
  "the searches of an account data import",
  { skip: withoutDatabase },
  () => {
    const { Types, UserModel } = queries ?? {};
    const { PrivacyImporter, createImporterState, getImporterState } =
      queries ?? {};

    // 5 listens of 3 songs, each searched once.
    const plays = ["one", "two", "one", "three", "two"].map((title, day) => ({
      endTime: `2026-03-0${day + 1} 12:00`,
      artistName: "singer",
      trackName: title,
      msPlayed: 180_000,
    }));

    let directory;
    let stateId;
    // The searches counted on the state of the import, as each one starts.
    const countedBefore = [];
    before(async () => {
      directory = await mkdtemp(join(tmpdir(), "music-metrics-import-"));
      const user = await UserModel.create({
        username: "listener",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default" },
      });
      const file = join(directory, "StreamingHistory0.json");
      await writeFile(file, JSON.stringify(plays));
      const state = await createImporterState(user._id.toString(), {
        type: "privacy",
        current: 0,
        total: plays.length,
        metadata: [file],
        status: "progress",
      });
      stateId = state._id.toString();

      const importer = new PrivacyImporter(user, {
        async search(title) {
          const { lookups } = await getImporterState(stateId);
          countedBefore.push([lookups.done, lookups.total]);
          return spotifyVersionOf(title);
        },
        async getArtist(id) {
          return { id, name: id, genres: [], images: [] };
        },
      });
      await importer.init(null, [file]);
      await importer.run(stateId);
    });
    after(() => rm(directory, { recursive: true }));

    it("counts each song searched, out of those it has to search", async () => {
      assert.deepEqual(countedBefore, [
        [0, 3],
        [1, 3],
        [2, 3],
      ]);
      const { lookups } = await getImporterState(stateId);
      assert.equal(lookups.done, 3);
      assert.equal(lookups.total, 3);
    });
  },
);

describe(
  "the client of an import paused while it waits its turn",
  { skip: withoutDatabase },
  () => {
    const { SpotifyAPI, Types } = queries ?? {};

    it("sends no request, not even for an artist it would take as missing", async () => {
      const pause = new AbortController();
      const client = new SpotifyAPI(
        new Types.ObjectId().toString(),
        async () => pause.abort(new Error("paused during its turn")),
        pause.signal,
      );

      await assert.rejects(
        client.getArtist("singer"),
        /paused during its turn/,
      );
      await assert.rejects(
        client.getSeveralTracks(["one"]),
        /paused during its turn/,
      );
      await assert.rejects(
        client.search("one", "singer"),
        /paused during its turn/,
      );
    });
  },
);
