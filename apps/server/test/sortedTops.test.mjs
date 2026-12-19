import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// The period of the statistics, which holds every listen.
const start = new Date("2026-01-01");
const end = new Date("2027-01-01");

const artists = [
  { id: "edith", name: "Édith Piaf", genres: ["chanson"] },
  { id: "zaz", name: "Zaz", genres: ["chanson", "pop"] },
  { id: "rapper", name: "MC Rap", genres: ["rap"] },
];

const albums = [
  { id: "bravo", name: "Bravo", artists: ["edith"] },
  { id: "akira", name: "Akira", artists: ["zaz"] },
];

// The songs, each on its album and credited to its artists in the order
// Spotify names them.
const songs = {
  rose: {
    name: "La vie en rose",
    album: "bravo",
    artists: ["edith"],
    duration_ms: 200_000,
  },
  champs: {
    name: "Les Champs-Élysées",
    album: "akira",
    artists: ["zaz", "rapper"],
    duration_ms: 150_000,
  },
  ailleurs: {
    name: "Ailleurs",
    album: "akira",
    artists: ["zaz"],
    duration_ms: 300_000,
  },
};

const byRank = { sort: "rank", order: "asc" };

// The ids of the items of a top, each with its rank.
const ranked = (top, item) => top.map((row) => [row[item].id, row.rank]);

// The listens of an account, a song and the time it was played for each, a
// day apart from the first of the month on.
const listensOf = (owner, month, played) =>
  played.map(([id, durationMs], day) => {
    const { album, artists: credited } = songs[id];
    return {
      owner,
      id,
      albumId: album,
      primaryArtistId: credited[0],
      artistIds: credited,
      durationMs,
      played_at: new Date(Date.UTC(2026, month, 1 + day, 12)),
    };
  });

describe("a top sorted or searched", { skip: withoutDatabase }, () => {
  const { AlbumModel, ArtistModel, InfosModel, TrackModel, Types } =
    queries ?? {};
  const { getBest, ItemType } = queries ?? {};

  // An account that listened to the rose 3 times, the champs twice and
  // ailleurs once: they rank in that order.
  const account = {
    settings: {
      nbElements: 10,
      metricUsed: "number",
      timezone: "Europe/Paris",
      blacklistedArtists: [],
    },
  };

  before(async () => {
    account._id = new Types.ObjectId();
    await ArtistModel.insertMany(artists.map((a) => ({ ...a, images: [] })));
    await AlbumModel.insertMany(albums.map((a) => ({ ...a, images: [] })));
    await TrackModel.insertMany(
      Object.entries(songs).map(([id, song]) => ({ id, ...song })),
    );
    const listened = ["rose", "rose", "rose", "champs", "champs", "ailleurs"];
    await InfosModel.insertMany(
      listensOf(
        account._id,
        5,
        listened.map((id) => [id, songs[id].duration_ms]),
      ),
    );
  });

  const topOf = (user, itemType, order, nb = 10, offset = 0) =>
    getBest(ItemType[itemType], user, start, end, nb, offset, order);
  const top = (...asked) => topOf(account, ...asked);

  it("keeps the rank of each song sorted by its title", async () => {
    const songsByTitle = await top("track", { sort: "name", order: "asc" });

    assert.deepEqual(ranked(songsByTitle, "track"), [
      ["ailleurs", 3],
      ["rose", 1],
      ["champs", 2],
    ]);
  });

  it("sorts an accented name with its bare letter", async () => {
    const artistsByName = await top("artist", { sort: "name", order: "asc" });

    // Édith before MC Rap and Zaz, not after them.
    assert.deepEqual(ranked(artistsByName, "artist"), [
      ["edith", 1],
      ["rapper", 3],
      ["zaz", 2],
    ]);
  });

  it("pages through a top in the order it is sorted", async () => {
    const longest = { sort: "duration", order: "desc" };

    const first = await top("track", longest, 2, 0);
    const second = await top("track", longest, 2, 2);

    assert.deepEqual(
      [...ranked(first, "track"), ...ranked(second, "track")],
      [
        ["ailleurs", 3],
        ["rose", 1],
        ["champs", 2],
      ],
    );
  });

  it("puts the artists without a genre last, whichever way", async () => {
    await ArtistModel.updateOne({ id: "edith" }, { genres: [] });
    try {
      const descending = await top("artist", { sort: "genres", order: "desc" });
      const ascending = await top("artist", { sort: "genres", order: "asc" });

      assert.deepEqual(ranked(descending, "artist"), [
        ["rapper", 3],
        ["zaz", 2],
        ["edith", 1],
      ]);
      assert.deepEqual(ranked(ascending, "artist"), [
        ["zaz", 2],
        ["rapper", 3],
        ["edith", 1],
      ]);
    } finally {
      await ArtistModel.updateOne({ id: "edith" }, { genres: ["chanson"] });
    }
  });

  it("finds a song by an artist it only features", async () => {
    const found = await top("track", { ...byRank, search: "rap" });

    assert.deepEqual(ranked(found, "track"), [["champs", 2]]);
  });

  it("finds a song by its album, best first", async () => {
    const found = await top("track", { ...byRank, search: "akira" });

    assert.deepEqual(ranked(found, "track"), [
      ["champs", 2],
      ["ailleurs", 3],
    ]);
  });

  it("finds a name typed without its accents or capitals", async () => {
    const byTitle = await top("track", { ...byRank, search: "ELYSEES" });
    const byArtist = await top("track", { ...byRank, search: "edith" });

    assert.deepEqual(ranked(byTitle, "track"), [["champs", 2]]);
    assert.deepEqual(ranked(byArtist, "track"), [["rose", 1]]);
  });

  it("finds an artist by one of its genres", async () => {
    const found = await top("artist", { ...byRank, search: "chanson" });

    assert.deepEqual(ranked(found, "artist"), [
      ["edith", 1],
      ["zaz", 2],
    ]);
  });

  it("finds an album by its artist, sorted by its name", async () => {
    const all = await top("album", { sort: "name", order: "desc" });
    const found = await top("album", { ...byRank, search: "piaf" });

    // Tied at 3 listens, Akira ranks before Bravo by its id.
    assert.deepEqual(ranked(all, "album"), [
      ["bravo", 2],
      ["akira", 1],
    ]);
    assert.deepEqual(ranked(found, "album"), [["bravo", 2]]);
  });

  it("finds an album by the artist its row names", async () => {
    await AlbumModel.updateOne({ id: "akira" }, { artists: [] });
    try {
      const found = await top("album", { ...byRank, search: "zaz" });

      assert.deepEqual(ranked(found, "album"), [["akira", 1]]);
    } finally {
      await AlbumModel.updateOne({ id: "akira" }, { artists: ["zaz"] });
    }
  });

  it("searches for the characters of a pattern as they are", async () => {
    const found = await top("track", { ...byRank, search: "(rose" });

    assert.deepEqual(found, []);
  });

  it("narrows the songs to a genre of their main artist, keeping their rank", async () => {
    const pop = await top("track", { ...byRank, genre: "pop" });
    // MC Rap is only featured on the champs: no song is rap.
    const rap = await top("track", { ...byRank, genre: "rap" });

    assert.deepEqual(ranked(pop, "track"), [
      ["champs", 2],
      ["ailleurs", 3],
    ]);
    assert.deepEqual(rap, []);
  });

  it("narrows the artists to the ones of a genre", async () => {
    const found = await top("artist", {
      sort: "name",
      order: "desc",
      genre: "chanson",
    });

    assert.deepEqual(ranked(found, "artist"), [
      ["zaz", 2],
      ["edith", 1],
    ]);
  });

  it("narrows the albums to a genre of the artist their row names", async () => {
    const found = await top("album", { ...byRank, genre: "pop" });

    assert.deepEqual(ranked(found, "album"), [["akira", 1]]);
  });

  it("narrows a search to a genre", async () => {
    const chanson = await top("track", {
      ...byRank,
      search: "rose",
      genre: "chanson",
    });
    const pop = await top("track", { ...byRank, search: "rose", genre: "pop" });

    assert.deepEqual(ranked(chanson, "track"), [["rose", 1]]);
    assert.deepEqual(pop, []);
  });

  it("keeps the share of each item out of all the listens", async () => {
    const found = await top("track", { ...byRank, search: "rose" });

    assert.deepEqual(
      found.map(({ count, total_count }) => [count, total_count]),
      [[3, 6]],
    );
  });

  describe("the number one its items are compared with", () => {
    // An account that listened to the rose 3 times, briefly, the champs twice
    // and ailleurs once, at length: the rose ranks first by its listens,
    // ailleurs by its listening time.
    const listener = { settings: { ...account.settings } };
    const byTime = () => ({
      ...listener,
      settings: { ...listener.settings, metricUsed: "duration" },
    });
    const listens = [
      ["rose", 100_000],
      ["rose", 100_000],
      ["rose", 100_000],
      ["champs", 150_000],
      ["champs", 150_000],
      ["ailleurs", 500_000],
    ];

    before(async () => {
      listener._id = new Types.ObjectId();
      await InfosModel.insertMany(listensOf(listener._id, 6, listens));
    });

    const firstOf = (found) =>
      found.map(({ first_count, first_duration_ms }) => [
        first_count,
        first_duration_ms,
      ]);

    it("is the first by listens, however the top is sorted, searched or paged", async () => {
      const byTitle = await topOf(listener, "track", {
        sort: "name",
        order: "asc",
      });
      const searched = await topOf(listener, "track", {
        ...byRank,
        search: "akira",
      });
      const secondPage = await topOf(listener, "track", byRank, 1, 1);

      assert.deepEqual(firstOf(byTitle), [
        [3, 300_000],
        [3, 300_000],
        [3, 300_000],
      ]);
      assert.deepEqual(firstOf(searched), [
        [3, 300_000],
        [3, 300_000],
      ]);
      assert.deepEqual(firstOf(secondPage), [[3, 300_000]]);
    });

    it("is the first by listening time, for an account that ranks by it", async () => {
      const found = await topOf(byTime(), "track", { ...byRank, genre: "pop" });

      // Tied with the rose at 300000ms, the champs ranks before it by its id.
      assert.deepEqual(ranked(found, "track"), [
        ["ailleurs", 1],
        ["champs", 2],
      ]);
      assert.deepEqual(firstOf(found), [
        [1, 500_000],
        [1, 500_000],
      ]);
    });

    it("is the first artist the account did not blacklist", async () => {
      const untouched = await topOf(listener, "artist", byRank);
      const blacklisting = {
        ...listener,
        settings: { ...listener.settings, blacklistedArtists: ["edith"] },
      };
      const blacklisted = await topOf(blacklisting, "artist", byRank);

      // Tied at 3 listens, Édith ranks before Zaz by her id.
      assert.deepEqual(firstOf(untouched)[0], [3, 300_000]);
      assert.deepEqual(firstOf(blacklisted)[0], [3, 800_000]);
    });
  });
});
