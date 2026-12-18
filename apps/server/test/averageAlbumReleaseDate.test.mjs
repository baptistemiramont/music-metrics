import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// The albums, each released on its date: one Spotify dates 0000, one before
// anything it plays came out, and the one of local files, which has no date.
const albums = {
  "album-2000": "2000-05-01",
  "album-2010": "2010",
  "undated-album": "0000",
  "album-1899": "1899",
  "local-album": "",
};

const start = new Date("2026-01-01T00:00:00Z");
const end = new Date("2026-02-01T00:00:00Z");

describe(
  "the average release date of the listened albums",
  { skip: withoutDatabase },
  () => {
    const { AlbumModel, InfosModel, Types, albumDateRatio } = queries ?? {};

    before(() =>
      AlbumModel.insertMany(
        Object.entries(albums).map(([id, release_date]) => ({
          id,
          name: id,
          artists: [],
          images: [],
          release_date,
        })),
      ),
    );

    // An account in Paris that played a song of each of these albums, one
    // listen a day from 5 January.
    async function accountListening(listened) {
      const account = {
        _id: new Types.ObjectId(),
        settings: { timezone: "Europe/Paris", blacklistedArtists: [] },
      };
      await InfosModel.insertMany(
        listened.map((album, day) => ({
          owner: account._id,
          id: `song-of-${album}`,
          albumId: album,
          primaryArtistId: "artist",
          artistIds: ["artist"],
          durationMs: 180_000,
          played_at: new Date(Date.UTC(2026, 0, 5 + day, 12)),
        })),
      );
      return account;
    }

    it("leaves out the albums without a known release date", async () => {
      const account = await accountListening([
        "album-2000",
        "album-2000",
        "album-2000",
        "album-2010",
        "undated-album",
        "undated-album",
        "album-1899",
        "local-album",
      ]);

      const [period] = await albumDateRatio(account, start, end, "all");

      assert.deepEqual(
        { year: period.totalYear, listens: period.count },
        { year: 2002.5, listens: 4 },
      );
    });

    it("leaves out a day when only albums without a known release date were played", async () => {
      const account = await accountListening(["album-2000", "undated-album"]);

      const days = await albumDateRatio(account, start, end, "day");

      assert.deepEqual(
        days.map((day) => [day._id, day.totalYear]),
        [[{ year: 2026, month: 1, day: 5 }, 2000]],
      );
    });
  },
);
