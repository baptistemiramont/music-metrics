import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// Bravo holds La vie en rose, Milord and Hymne à l'amour. La vie en rose is
// shown under its single, Milord was only ever played from its single, and
// Padam, from another album, is not on Bravo.
const listens = [
  ["rose-single", "bravo", 2],
  ["rose-single", "rose-ep", 3],
  ["rose-single", "bestof", 1],
  ["milord-single", "milord-ep", 4],
  ["hymne", "bravo", 1],
  ["padam", "other", 10],
];

describe("the songs of an album", { skip: withoutDatabase }, () => {
  const { AlbumModel, InfosModel, TrackModel, Types } = queries ?? {};
  const { getAlbumSongs } = queries ?? {};

  const owner = Types && new Types.ObjectId();
  const account = { _id: owner };

  before(async () => {
    await AlbumModel.insertMany([
      {
        id: "bravo",
        name: "Bravo",
        artists: ["edith"],
        images: [],
        tracklist: [
          { id: "rose-album", isrc: "FRZ019500001" },
          { id: "milord-album", isrc: "FRZ019500002" },
          { id: "hymne", isrc: "FRZ019500003" },
        ],
      },
      { id: "bestof", name: "Best of Piaf", artists: ["edith"], images: [] },
    ]);
    await TrackModel.insertMany(
      [
        ["rose-single", "rose-ep", "FRZ019500001"],
        ["rose-album", "bravo", undefined, "rose-single"],
        ["milord-single", "milord-ep", "FRZ019500002"],
        ["hymne", "bravo", "FRZ019500003"],
        ["padam", "other", "FRZ019500004"],
      ].map(([id, album, isrc, mergedInto]) => ({
        id,
        name: id,
        album,
        artists: ["edith"],
        duration_ms: 200_000,
        isrc,
        mergedInto,
      })),
    );
    let day = 0;
    await InfosModel.insertMany(
      listens.flatMap(([id, albumId, count]) =>
        Array.from({ length: count }, () => ({
          owner,
          id,
          albumId,
          primaryArtistId: "edith",
          artistIds: ["edith"],
          durationMs: 200_000,
          played_at: new Date(Date.UTC(2026, 0, 1 + (day += 1))),
        })),
      ),
    );
    await InfosModel.create({
      owner,
      id: "hymne",
      albumId: "bravo",
      primaryArtistId: "edith",
      artistIds: ["edith"],
      durationMs: 200_000,
      played_at: new Date(Date.UTC(2026, 5, 1)),
      blacklistedBy: "listen",
    });
  });

  it("count all the listens of each song on its tracklist, the most listened first, with those played from the album", async () => {
    const songs = await getAlbumSongs(account, "bravo");

    assert.deepEqual(
      songs.map(({ track, count, fromAlbum }) => [track.id, count, fromAlbum]),
      [
        ["rose-single", 6, 2],
        ["milord-single", 4, 0],
        ["hymne", 1, 1],
      ],
    );
  });

  it("are the songs played from the album, while Spotify has not listed its tracklist", async () => {
    const songs = await getAlbumSongs(account, "bestof");

    assert.deepEqual(
      songs.map(({ track, count, fromAlbum }) => [track.id, count, fromAlbum]),
      [["rose-single", 6, 1]],
    );
  });
});
