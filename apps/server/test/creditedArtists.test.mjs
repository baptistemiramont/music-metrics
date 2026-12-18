import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// The period of the statistics, which holds every listen.
const start = new Date("2026-01-01");
const end = new Date("2027-01-01");

// The songs, each credited to its artists in the order Spotify names them.
const songs = {
  duet: { album: "first-album", artists: ["singer", "rapper"] },
  solo: { album: "first-album", artists: ["singer"] },
  featuring: { album: "second-album", artists: ["another-singer", "rapper"] },
  encore: { album: "second-album", artists: ["rapper"] },
};

describe("a listen", { skip: withoutDatabase }, () => {
  const { AlbumModel, ArtistModel, InfosModel, TrackModel, Types } =
    queries ?? {};
  const {
    getBest,
    getFirstAndLastListened,
    getRankOf,
    getTotalListeningOfArtist,
    ItemType,
  } = queries ?? {};

  before(async () => {
    await ArtistModel.insertMany(
      ["singer", "rapper", "another-singer"].map((id) => ({
        id,
        name: id,
        images: [],
        genres: [],
      })),
    );
    await AlbumModel.insertMany([
      { id: "first-album", name: "First", artists: ["singer"], images: [] },
      { id: "second-album", name: "Second", artists: ["another-singer"] },
    ]);
    await TrackModel.insertMany(
      Object.entries(songs).map(([id, song]) => ({
        id,
        name: id,
        duration_ms: 180_000,
        ...song,
      })),
    );
  });

  // An account that listened to these songs, one a day from the first of June.
  async function accountListening(names, blacklistedArtists = []) {
    const account = {
      _id: new Types.ObjectId(),
      settings: {
        nbElements: 10,
        metricUsed: "number",
        timezone: "Europe/Paris",
        blacklistedArtists,
      },
    };
    await InfosModel.insertMany(
      names.map((name, day) => {
        const { album, artists } = songs[name];
        return {
          owner: account._id,
          id: name,
          albumId: album,
          primaryArtistId: artists[0],
          artistIds: artists,
          durationMs: 180_000,
          played_at: new Date(Date.UTC(2026, 5, 1 + day, 12)),
        };
      }),
    );
    return account;
  }

  it("counts for each credited artist of its song in the top artists", async () => {
    const account = await accountListening(["duet", "solo", "solo"]);

    const top = await getBest(ItemType.artist, account, start, end, 10, 0);

    assert.deepEqual(
      top.map(({ artist, count }) => [artist.id, count]),
      [
        ["singer", 3],
        ["rapper", 1],
      ],
    );
  });

  it("counts once in the listens the top artists take their share of", async () => {
    const account = await accountListening(["duet", "solo", "solo"]);

    const top = await getBest(ItemType.artist, account, start, end, 10, 0);

    assert.deepEqual(
      top.map(({ total_count, total_duration_ms }) => [
        total_count,
        total_duration_ms,
      ]),
      [
        [3, 540_000],
        [3, 540_000],
      ],
    );
  });

  it("leaves a blacklisted artist out of the top artists, even featured", async () => {
    const account = await accountListening(
      ["featuring", "featuring", "duet"],
      ["rapper"],
    );

    const top = await getBest(ItemType.artist, account, start, end, 10, 0);

    assert.deepEqual(
      top.map(({ artist, count }) => [artist.id, count]),
      [
        ["another-singer", 2],
        ["singer", 1],
      ],
    );
  });

  it("ranks an artist heard only as featured", async () => {
    const account = await accountListening(["solo", "solo", "featuring"]);

    const rank = await getRankOf(ItemType.artist, account, "rapper");

    assert.equal(rank.index, 2);
    assert.deepEqual(
      rank.results.map(({ id, count }) => [id, count]),
      [
        ["singer", 2],
        ["another-singer", 1],
        ["rapper", 1],
      ],
    );
  });

  it("counts on the page of each credited artist, telling which ones they are featured on", async () => {
    const account = await accountListening(["featuring", "duet", "encore"]);

    const { count, featured, differents } = await getTotalListeningOfArtist(
      account,
      "rapper",
    );

    assert.deepEqual(
      { count, featured, differents },
      { count: 3, featured: 2, differents: 3 },
    );
  });

  it("is the first or last listen of an artist heard only as featured", async () => {
    const account = await accountListening(["solo", "featuring", "duet"]);

    const { first, last } = await getFirstAndLastListened(account, "rapper");

    assert.deepEqual([first.track.id, last.track.id], ["featuring", "duet"]);
  });
});
