import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";
import { playsOf, spotifyVersionOf } from "./extendedHistory.mjs";

const queries = await importQueries();

// Versions neither stored nor met earlier in the history: the import asks
// Spotify for them in 3 requests, of 50, 50 and 20.
const unknownIds = Array.from({ length: 120 }, (_, i) => `paused-${i}`);

// Answers as Spotify does, keeps the size of each request, and runs what is
// given for a request while it is under way, by its number.
function fakeSpotify(duringRequest) {
  const asked = [];
  return {
    asked,
    async getSeveralTracks(ids) {
      asked.push(ids.length);
      duringRequest[asked.length]?.();
      return ids.map((id) => spotifyVersionOf(id));
    },
    async getArtist(id) {
      return { id, name: id, genres: [], images: [] };
    },
  };
}

describe(
  "an extended streaming history import paused by its account",
  { skip: withoutDatabase },
  () => {
    const { InfosModel, Types, UserModel } = queries ?? {};
    const {
      FullPrivacyImporter,
      clearCache,
      createImporterState,
      getImporterState,
    } = queries ?? {};

    const duringRequest = {};
    const spotify = fakeSpotify(duringRequest);
    let directory;
    let user;
    let file;
    let stateId;
    let paused;
    before(async () => {
      directory = await mkdtemp(join(tmpdir(), "music-metrics-import-"));
      user = await UserModel.create({
        username: "listener",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default" },
      });
      const plays = playsOf(unknownIds);
      file = join(directory, "plays.json");
      await writeFile(file, JSON.stringify(plays));
      const state = await createImporterState(user._id.toString(), {
        type: "full-privacy",
        current: 0,
        total: plays.length,
        metadata: [file],
        status: "progress",
      });
      stateId = state._id.toString();

      const importer = new FullPrivacyImporter(user, spotify);
      duringRequest[2] = () => importer.pause();
      await importer.init(null, [file]);
      await assert.rejects(importer.run(stateId), {
        name: "ImportPausedError",
      });
      paused = await getImporterState(stateId);
    });
    after(() => rm(directory, { recursive: true }));

    it("stops before its next request to Spotify", () => {
      assert.deepEqual(spotify.asked, [50, 50]);
    });

    it("counts the versions it asked Spotify for, out of those it has to", () => {
      assert.equal(paused.lookups.done, 100);
      assert.equal(paused.lookups.total, 120);
    });

    it("resumes where it stopped, and stores every listen once", async () => {
      // Emptied when an import resumes.
      clearCache(user._id.toString());
      const resumed = new FullPrivacyImporter(user, spotify);
      await resumed.init(await getImporterState(stateId), [file]);
      await resumed.run(stateId);

      assert.deepEqual(spotify.asked, [50, 50, 20]);
      const listens = await InfosModel.find({ owner: user._id });
      assert.deepEqual(listens.map(({ id }) => id).sort(), unknownIds.sort());
      const state = await getImporterState(stateId);
      assert.equal(state.lookups.done, 20);
      assert.equal(state.lookups.total, 20);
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
