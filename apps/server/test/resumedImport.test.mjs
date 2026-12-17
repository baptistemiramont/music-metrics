import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// Met earlier in the history, kept in the cache of the import: their listens
// make a batch, which the import stores at once.
const cachedIds = Array.from({ length: 20 }, (_, i) => `cached-${i}`);

// Stored by the polling: the import looks for them with the next versions it
// does not know, 45 at a time.
const storedIds = Array.from({ length: 45 }, (_, i) => `stored-${i}`);

// The plays of the extended streaming history of these versions, by their
// Spotify ids, one a day from the first of March.
const playsOf = (ids) =>
  ids.map((id, day) => ({
    ts: new Date(Date.UTC(2026, 2, 1 + day, 12)).toISOString(),
    ms_played: 180_000,
    spotify_track_uri: `spotify:track:${id}`,
    master_metadata_track_name: id,
    master_metadata_album_artist_name: "singer",
  }));

// A version as Spotify returns it.
const spotifyVersionOf = (id) => ({
  id,
  name: id,
  duration_ms: 180_000,
  album: { id: "album" },
  artists: [{ id: "singer", name: "singer" }],
});

describe(
  "an extended streaming history import stopped after a batch",
  { skip: withoutDatabase },
  () => {
    const { InfosModel, TrackModel, Types, UserModel } = queries ?? {};
    const { FullPrivacyImporter, createImporterState, getImporterState } =
      queries ?? {};
    const { clearCache, setToCacheString } = queries ?? {};

    let directory;
    before(async () => {
      directory = await mkdtemp(join(tmpdir(), "music-metrics-import-"));
      await TrackModel.insertMany(
        [...storedIds, ...cachedIds].map((id) => ({
          id,
          name: id,
          album: "album",
          artists: ["singer"],
          duration_ms: 180_000,
        })),
      );
    });
    after(() => rm(directory, { recursive: true }));

    // Imports the plays of these versions for an account of its own, until the
    // play that follows them stops the import.
    const stopAfter = async (ids) => {
      const user = await UserModel.create({
        username: "listener",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default" },
      });
      const userId = user._id.toString();
      for (const id of cachedIds) {
        setToCacheString(userId, id, {
          exists: true,
          track: spotifyVersionOf(id),
        });
      }
      // Its listen cannot be read, which stops the import as a request to
      // Spotify that keeps failing would.
      setToCacheString(userId, "unreadable", {
        exists: true,
        track: { id: "unreadable" },
      });
      const plays = playsOf([...ids, "unreadable"]);
      const file = join(directory, `${userId}.json`);
      await writeFile(file, JSON.stringify(plays));
      const state = await createImporterState(userId, {
        type: "full-privacy",
        current: 0,
        total: plays.length,
        metadata: [file],
        status: "progress",
      });
      const stateId = state._id.toString();

      const importer = new FullPrivacyImporter(user);
      await importer.init(null, [file]);
      await assert.rejects(importer.run(stateId));
      return { user, userId, file, stateId };
    };

    it("resumes from the first play whose version it was still looking for", async () => {
      const { user, userId, file, stateId } = await stopAfter([
        storedIds[0],
        ...cachedIds,
      ]);
      assert.equal((await getImporterState(stateId)).current, 0);

      // Emptied when the import is retried or resumed after a restart.
      clearCache(userId);
      setToCacheString(userId, "unreadable", { exists: false });
      const resumed = new FullPrivacyImporter(user);
      await resumed.init(await getImporterState(stateId), [file]);
      await resumed.run(stateId);

      const listens = await InfosModel.find({ owner: userId }).sort({
        played_at: 1,
      });
      assert.deepEqual(
        listens.map(({ id }) => id),
        [storedIds[0], ...cachedIds],
      );
    });

    it("resumes after the plays whose versions it has found", async () => {
      const { stateId } = await stopAfter([...storedIds, ...cachedIds]);

      assert.equal(
        (await getImporterState(stateId)).current,
        storedIds.length + cachedIds.length,
      );
    });
  },
);
