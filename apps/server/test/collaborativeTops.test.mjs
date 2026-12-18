import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// The period of the statistics, which holds every listen.
const start = new Date("2026-01-01");
const end = new Date("2027-01-01");

const UNIDENTIFIED = "local-unidentified";

// The songs, each on its album and credited to its artists in the order
// Spotify names them.
const songs = {
  duet: { album: "first-album", artists: ["singer", "rapper"] },
  solo: { album: "first-album", artists: ["singer"] },
  featuring: { album: "second-album", artists: ["another-singer", "rapper"] },
  encore: { album: "second-album", artists: ["rapper"] },
  [UNIDENTIFIED]: { album: UNIDENTIFIED, artists: [UNIDENTIFIED] },
};

// What a listen was: a song, played from its own album or from the one named
// after it.
const listenOf = (play) => {
  const [id, album = songs[id].album] = play.split(" from ");
  return { id, albumId: album, artistIds: songs[id].artists };
};

describe("the tops shared by accounts", { skip: withoutDatabase }, () => {
  const { AlbumModel, ArtistModel, InfosModel, TrackModel, Types, UserModel } =
    queries ?? {};
  const {
    CollaborativeMode,
    getCollaborativeBestAlbums,
    getCollaborativeBestArtists,
    getCollaborativeBestSongs,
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
      { id: "compilation", name: "Compilation", artists: ["rapper"] },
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

  // An account that played each of these as many times as it says, one a
  // day from the first of June of the year. Its id, as the routes give it.
  async function accountListening(plays, blacklistedArtists = [], year = 2026) {
    const account = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default", blacklistedArtists },
    });
    const listens = Object.entries(plays).flatMap(([play, times]) =>
      Array(times).fill(listenOf(play)),
    );
    await InfosModel.insertMany(
      listens.map(({ id, albumId, artistIds }, day) => ({
        owner: account._id,
        id,
        albumId,
        primaryArtistId: artistIds[0],
        artistIds,
        durationMs: 180_000,
        played_at: new Date(Date.UTC(year, 5, 1 + day, 12)),
      })),
    );
    return account._id.toString();
  }

  // The ranking of a top: each item by its id, the listens of each account,
  // and the share it ranks by.
  const rankingOf = (top, accounts, share) =>
    top.map((item) => [
      item._id,
      ...accounts.map((account) => item[account]),
      item[share],
    ]);

  it("ranks the songs by the average of the share each account gives them", async () => {
    const me = await accountListening({ solo: 3, duet: 1 });
    const friend = await accountListening({ solo: 1, duet: 2, encore: 5 });

    const top = await getCollaborativeBestSongs(
      [me, friend],
      start,
      end,
      CollaborativeMode.AVERAGE,
      50,
    );

    assert.deepEqual(rankingOf(top, [me, friend], "average_percents"), [
      ["solo", 3, 1, 0.4375],
      ["encore", 0, 5, 0.3125],
      ["duet", 1, 2, 0.25],
    ]);
  });

  it("ranks the songs by the smallest share an account gives them", async () => {
    const me = await accountListening({ solo: 3, duet: 1 });
    const friend = await accountListening({ solo: 1, duet: 2, encore: 5 });

    const top = await getCollaborativeBestSongs(
      [me, friend],
      start,
      end,
      CollaborativeMode.MINIMA,
      50,
    );

    assert.deepEqual(rankingOf(top, [me, friend], "minima"), [
      ["duet", 1, 2, 0.25],
      ["solo", 3, 1, 0.125],
      ["encore", 0, 5, 0],
    ]);
  });

  it("keeps as many songs as asked, each with its album and main artist", async () => {
    const me = await accountListening({ solo: 3, duet: 1 });
    const friend = await accountListening({ solo: 1, duet: 2, encore: 5 });

    const top = await getCollaborativeBestSongs(
      [me, friend],
      start,
      end,
      CollaborativeMode.AVERAGE,
      2,
    );

    assert.deepEqual(
      top.map(({ track, album, artist }) => [track.id, album.id, artist.id]),
      [
        ["solo", "first-album", "singer"],
        ["encore", "second-album", "rapper"],
      ],
    );
  });

  it("ranks the songs of equal shares by id", async () => {
    const plays = { solo: 1, featuring: 1, encore: 1, duet: 1 };
    const me = await accountListening(plays);
    const friend = await accountListening(plays);

    const top = await getCollaborativeBestSongs(
      [me, friend],
      start,
      end,
      CollaborativeMode.MINIMA,
      50,
    );

    assert.deepEqual(
      top.map(({ _id }) => _id),
      ["duet", "encore", "featuring", "solo"],
    );
  });

  it("leaves the unidentified local files out of the songs, but not out of the shares", async () => {
    const me = await accountListening({ solo: 2, [UNIDENTIFIED]: 2 });
    const friend = await accountListening({ solo: 2 });

    const top = await getCollaborativeBestSongs(
      [me, friend],
      start,
      end,
      CollaborativeMode.AVERAGE,
      50,
    );

    assert.deepEqual(rankingOf(top, [me, friend], "average_percents"), [
      ["solo", 2, 2, 0.75],
    ]);
  });

  it("counts a listen for the album it was played from", async () => {
    const me = await accountListening({ solo: 3, "solo from compilation": 1 });
    const friend = await accountListening({
      "solo from compilation": 1,
      encore: 7,
    });

    const top = await getCollaborativeBestAlbums(
      [me, friend],
      start,
      end,
      CollaborativeMode.AVERAGE,
    );

    assert.deepEqual(rankingOf(top, [me, friend], "average_percents"), [
      ["second-album", 0, 7, 0.4375],
      ["first-album", 3, 0, 0.375],
      ["compilation", 1, 1, 0.1875],
    ]);
  });

  it("gives each album the first of its artists", async () => {
    const me = await accountListening({ solo: 3, "solo from compilation": 1 });
    const friend = await accountListening({
      "solo from compilation": 1,
      encore: 7,
    });

    const top = await getCollaborativeBestAlbums(
      [me, friend],
      start,
      end,
      CollaborativeMode.AVERAGE,
    );

    assert.deepEqual(
      top.map(({ album, artist }) => [album.id, artist.id]),
      [
        ["second-album", "another-singer"],
        ["first-album", "singer"],
        ["compilation", "rapper"],
      ],
    );
  });

  it("counts a listen for each credited artist, but the ones its own account blacklisted", async () => {
    const me = await accountListening({ duet: 2, solo: 2 }, ["rapper"]);
    const friend = await accountListening({ featuring: 2, encore: 4, solo: 2 });

    const top = await getCollaborativeBestArtists(
      [me, friend],
      start,
      end,
      CollaborativeMode.AVERAGE,
    );

    assert.deepEqual(rankingOf(top, [me, friend], "average_percents"), [
      ["singer", 4, 2, 0.625],
      ["rapper", 0, 6, 0.375],
      ["another-singer", 0, 2, 0.125],
    ]);
    assert.deepEqual(
      top.map(({ artist }) => artist.name),
      ["singer", "rapper", "another-singer"],
    );
  });

  it("gives no share of the songs to an account that listened to nothing in the period", async () => {
    const me = await accountListening({ solo: 3, duet: 1 });
    const silent = await accountListening({ solo: 2, encore: 1 }, [], 2025);

    const average = await getCollaborativeBestSongs(
      [me, silent],
      start,
      end,
      CollaborativeMode.AVERAGE,
      50,
    );
    const minima = await getCollaborativeBestSongs(
      [me, silent],
      start,
      end,
      CollaborativeMode.MINIMA,
      50,
    );

    assert.deepEqual(rankingOf(average, [me, silent], "average_percents"), [
      ["solo", 3, 0, 0.375],
      ["duet", 1, 0, 0.125],
    ]);
    assert.deepEqual(rankingOf(minima, [me, silent], "minima"), [
      ["duet", 1, 0, 0],
      ["solo", 3, 0, 0],
    ]);
  });

  it("gives no share of the albums and the artists to an account that listened to nothing in the period", async () => {
    const me = await accountListening({ solo: 3, duet: 1 });
    const silent = await accountListening({ solo: 2, encore: 1 }, [], 2025);

    const rankings = {};
    for (const [name, top] of [
      ["albums", getCollaborativeBestAlbums],
      ["artists", getCollaborativeBestArtists],
    ]) {
      for (const [mode, share] of [
        [CollaborativeMode.AVERAGE, "average_percents"],
        [CollaborativeMode.MINIMA, "minima"],
      ]) {
        const ranked = await top([me, silent], start, end, mode);
        rankings[`${name} ${mode}`] = rankingOf(ranked, [me, silent], share);
      }
    }

    assert.deepEqual(rankings, {
      "albums average": [["first-album", 4, 0, 0.5]],
      "albums minima": [["first-album", 4, 0, 0]],
      "artists average": [
        ["singer", 4, 0, 0.5],
        ["rapper", 1, 0, 0.125],
      ],
      "artists minima": [
        ["rapper", 1, 0, 0],
        ["singer", 4, 0, 0],
      ],
    });
  });

  it("gives no share to an account that no longer exists", async () => {
    const me = await accountListening({ solo: 3, duet: 1 });
    const gone = new Types.ObjectId().toString();

    const top = await getCollaborativeBestSongs(
      [me, gone],
      start,
      end,
      CollaborativeMode.AVERAGE,
      50,
    );

    assert.deepEqual(rankingOf(top, [me, gone], "average_percents"), [
      ["solo", 3, 0, 0.375],
      ["duet", 1, 0, 0.125],
    ]);
  });

  it("leaves the unidentified local files out of the artists, but not out of the shares", async () => {
    const me = await accountListening({ solo: 2, [UNIDENTIFIED]: 2 });
    const friend = await accountListening({ solo: 2 });

    const top = await getCollaborativeBestArtists(
      [me, friend],
      start,
      end,
      CollaborativeMode.AVERAGE,
    );

    assert.deepEqual(rankingOf(top, [me, friend], "average_percents"), [
      ["singer", 2, 2, 0.75],
    ]);
  });
});
