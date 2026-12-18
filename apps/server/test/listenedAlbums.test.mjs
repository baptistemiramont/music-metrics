import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// La vie en rose, its primary version on Bravo, played from Bravo, from a
// best of and from an album since deleted.
const listens = [
  ["bravo", new Date(Date.UTC(2026, 5, 1, 12))],
  ["bestof", new Date(Date.UTC(2026, 5, 2, 12))],
  ["bestof", new Date(Date.UTC(2026, 5, 3, 12))],
  ["gone", new Date(Date.UTC(2026, 5, 4, 12))],
];

describe(
  "the albums the listens of a song were played from",
  { skip: withoutDatabase },
  () => {
    const { AlbumModel, ArtistModel, InfosModel, TrackModel, Types } =
      queries ?? {};
    const { getListenedAlbumsOfTrack, getSongs, getTrackRecentHistory } =
      queries ?? {};

    const owner = Types && new Types.ObjectId();
    const account = { _id: owner };
    const rose = { id: "rose", album: "bravo" };

    before(async () => {
      await ArtistModel.create({
        id: "edith",
        name: "Édith Piaf",
        genres: [],
        images: [],
      });
      await AlbumModel.insertMany([
        { id: "bravo", name: "Bravo", artists: ["edith"], images: [] },
        { id: "bestof", name: "Best of Piaf", artists: ["edith"], images: [] },
      ]);
      await TrackModel.create({
        id: "rose",
        name: "La vie en rose",
        album: "bravo",
        artists: ["edith"],
        duration_ms: 200_000,
      });
      await InfosModel.insertMany(
        listens.map(([albumId, played_at]) => ({
          owner,
          id: "rose",
          albumId,
          primaryArtistId: "edith",
          artistIds: ["edith"],
          durationMs: 200_000,
          played_at,
        })),
      );
    });

    it("are shown on its listens in the history, the album of its primary version standing for one gone", async () => {
      const history = await getSongs(owner.toString(), 0, 20);

      assert.deepEqual(
        history.map(({ album }) => album?.id),
        ["bravo", "bestof", "bestof", "bravo"],
      );
    });

    it("are shown on its latest listens, on its page", async () => {
      const recent = await getTrackRecentHistory(account, rose);

      assert.deepEqual(
        recent.map(({ album }) => album?.id),
        ["bravo", "bestof", "bestof", "bravo"],
      );
    });

    it("count its listens from each, the most listened first, a gone one under the album of its primary version", async () => {
      const listened = await getListenedAlbumsOfTrack(account, rose);

      assert.deepEqual(
        listened.map(({ album, count }) => [album.id, album.name, count]),
        [
          ["bestof", "Best of Piaf", 2],
          ["bravo", "Bravo", 2],
        ],
      );
    });
  },
);
