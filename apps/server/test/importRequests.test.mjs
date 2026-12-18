import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";
import { playsOf, spotifyVersionOf } from "./extendedHistory.mjs";

const queries = await importQueries();

// Versions neither stored nor met earlier in the history, by one singer
// neither: the import asks Spotify for all of them.
const unknownIds = Array.from({ length: 120 }, (_, i) => `unknown-${i}`);

// Answers as Spotify does, and keeps what each request asked for.
function fakeSpotify() {
  const asked = { versions: [], artists: [] };
  return {
    asked,
    async getSeveralTracks(ids) {
      asked.versions.push(ids.length);
      return ids.map((id) => spotifyVersionOf(id));
    },
    async getArtist(id) {
      asked.artists.push(id);
      return { id, name: id, genres: [], images: [] };
    },
  };
}

describe(
  "the requests of an extended streaming history import",
  { skip: withoutDatabase },
  () => {
    const { Types, UserModel } = queries ?? {};
    const { FullPrivacyImporter, createImporterState } = queries ?? {};

    const spotify = fakeSpotify();
    let directory;
    before(async () => {
      directory = await mkdtemp(join(tmpdir(), "music-metrics-import-"));
      const user = await UserModel.create({
        username: "listener",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default" },
      });
      const plays = playsOf(unknownIds);
      const file = join(directory, "plays.json");
      await writeFile(file, JSON.stringify(plays));
      const state = await createImporterState(user._id.toString(), {
        type: "full-privacy",
        current: 0,
        total: plays.length,
        metadata: [file],
        status: "progress",
      });

      const importer = new FullPrivacyImporter(user, spotify);
      await importer.init(null, [file]);
      await importer.run(state._id.toString());
    });
    after(() => rm(directory, { recursive: true }));

    it("ask Spotify for its unknown versions 50 at a time", () => {
      assert.deepEqual(spotify.asked.versions, [50, 50, 20]);
    });

    it("ask for the artists of those versions through the same client", () => {
      assert.deepEqual(spotify.asked.artists, ["singer"]);
    });
  },
);
