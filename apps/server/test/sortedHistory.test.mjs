import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// The songs, each on its album and credited to its artists in the order
// Spotify names them.
const songs = {
  rose: { name: "La vie en rose", album: "bravo", artists: ["edith"] },
  champs: {
    name: "Les Champs-Élysées",
    album: "akira",
    artists: ["zaz", "rapper"],
  },
  ailleurs: { name: "Ailleurs", album: "akira", artists: ["zaz"] },
};

// The listens of the account, a day apart from the first of June, each
// listened for as long as it says, from the album of the primary version of
// its song unless it says another.
const listens = [
  ["rose", 200_000],
  ["champs", 30_000],
  ["ailleurs", 300_000],
  ["rose", 100_000, "bestof"],
];

// The songs of the listens, in the order they come.
const ids = (history) => history.map(({ id }) => id);

describe("a history sorted or searched", { skip: withoutDatabase }, () => {
  const { AlbumModel, ArtistModel, InfosModel, TrackModel, Types } =
    queries ?? {};
  const { getSongs } = queries ?? {};

  const owner = Types && new Types.ObjectId();

  before(async () => {
    await ArtistModel.insertMany([
      { id: "edith", name: "Édith Piaf", genres: ["chanson"], images: [] },
      { id: "zaz", name: "Zaz", genres: ["pop"], images: [] },
      { id: "rapper", name: "MC Rap", genres: ["rap"], images: [] },
    ]);
    await AlbumModel.insertMany([
      { id: "bravo", name: "Bravo", artists: ["edith"], images: [] },
      { id: "akira", name: "Akira", artists: ["zaz"], images: [] },
      { id: "bestof", name: "Best of Piaf", artists: ["edith"], images: [] },
    ]);
    await TrackModel.insertMany(
      Object.entries(songs).map(([id, song]) => ({
        id,
        duration_ms: 300_000,
        ...song,
      })),
    );
    await InfosModel.insertMany(
      listens.map(([id, durationMs, album], day) => ({
        owner,
        id,
        albumId: album ?? songs[id].album,
        primaryArtistId: songs[id].artists[0],
        artistIds: songs[id].artists,
        durationMs,
        played_at: new Date(Date.UTC(2026, 5, 1 + day, 12)),
      })),
    );
  });

  const history = (order) =>
    getSongs(owner.toString(), 0, 20, undefined, order);

  it("lists the latest listen first by default", async () => {
    assert.deepEqual(ids(await history()), [
      "rose",
      "ailleurs",
      "champs",
      "rose",
    ]);
  });

  it("lists the oldest listen first", async () => {
    const oldest = await history({ sort: "date", order: "asc" });

    assert.deepEqual(ids(oldest), ["rose", "champs", "ailleurs", "rose"]);
  });

  it("lists the listen listened to the longest first", async () => {
    const longest = await history({ sort: "duration", order: "desc" });

    assert.deepEqual(
      longest.map(({ id, durationMs }) => [id, durationMs]),
      [
        ["ailleurs", 300_000],
        ["rose", 200_000],
        ["rose", 100_000],
        ["champs", 30_000],
      ],
    );
  });

  it("finds the listens of a song by the artist it features", async () => {
    const found = await history({ sort: "date", order: "desc", search: "rap" });

    assert.deepEqual(ids(found), ["champs"]);
  });

  it("finds the listens of the songs of an album", async () => {
    const found = await history({
      sort: "date",
      order: "asc",
      search: "akira",
    });

    assert.deepEqual(ids(found), ["champs", "ailleurs"]);
  });

  it("finds a listen by the album it was played from, not the album of its primary version", async () => {
    const bestOf = await history({
      sort: "date",
      order: "asc",
      search: "best of",
    });
    const bravo = await history({
      sort: "date",
      order: "asc",
      search: "bravo",
    });

    assert.deepEqual(
      bestOf.map(({ id, durationMs }) => [id, durationMs]),
      [["rose", 100_000]],
    );
    assert.deepEqual(
      bravo.map(({ id, durationMs }) => [id, durationMs]),
      [["rose", 200_000]],
    );
  });

  it("narrows the listens to a genre of the main artist of their song", async () => {
    const pop = await history({ sort: "date", order: "asc", genre: "pop" });
    // MC Rap is only featured on the champs: no listen is rap.
    const rap = await history({ sort: "date", order: "asc", genre: "rap" });

    assert.deepEqual(ids(pop), ["champs", "ailleurs"]);
    assert.deepEqual(ids(rap), []);
  });

  it("finds the listens of an artist typed without accents", async () => {
    const found = await history({
      sort: "date",
      order: "desc",
      search: "EDITH",
    });

    assert.deepEqual(ids(found), ["rose", "rose"]);
  });
});
