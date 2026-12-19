import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

// Paris is an hour ahead of UTC in winter
const parisDay = (day) => new Date(`${day}T00:00:00+01:00`);
const march = [parisDay("2026-03-01"), parisDay("2026-04-01")];
const MINUTE = 60_000;

// Spotify's "Various Artists", the first artist of most compilations
const VARIOUS_ARTISTS = "0LyfQWJT6nXafLPZqxe9Of";

// Albums, each { id, released, type, artist }, each holding a song named after
// it and by its artist, "<id>-artist" unless told otherwise. A song can also
// have a version merged into it, from an album released on merged.
async function catalog(albums) {
  const { AlbumModel, ArtistModel, TrackModel } = queries;
  const artistOf = (album) => album.artist ?? `${album.id}-artist`;
  await ArtistModel.insertMany(
    [...new Set(albums.map(artistOf))].map((id) => ({
      id,
      name: id,
      images: [],
    })),
  );
  await AlbumModel.insertMany(
    albums.flatMap((album) => [
      {
        id: album.id,
        name: album.id,
        release_date: album.released,
        album_type: album.type ?? "album",
        artists: [artistOf(album)],
        images: [],
      },
      ...(album.merged
        ? [
            {
              id: `${album.id}-earlier`,
              name: `${album.id}-earlier`,
              release_date: album.merged,
              album_type: "album",
              artists: [artistOf(album)],
              images: [],
            },
          ]
        : []),
    ]),
  );
  await TrackModel.insertMany(
    albums.flatMap((album) => [
      {
        id: `${album.id}-song`,
        name: `${album.id}-song`,
        duration_ms: 3 * MINUTE,
        album: album.id,
        artists: [artistOf(album)],
      },
      ...(album.merged
        ? [
            {
              id: `${album.id}-earlier-song`,
              name: `${album.id}-song`,
              duration_ms: 3 * MINUTE,
              album: `${album.id}-earlier`,
              artists: [artistOf(album)],
              mergedInto: `${album.id}-song`,
            },
          ]
        : []),
    ]),
  );
  return new Map(albums.map((album) => [album.id, artistOf(album)]));
}

// The listens of the owner to the songs of these albums, each { album, at } of
// 3 minutes, removed or by a blacklisted artist when left says so
const listened = (owner, artists, plays) =>
  queries.InfosModel.insertMany(
    plays.map(({ album, at, left }) => ({
      owner,
      id: `${album}-song`,
      albumId: album,
      primaryArtistId: artists.get(album),
      artistIds: [artists.get(album)],
      durationMs: 3 * MINUTE,
      played_at: new Date(at),
      ...(left && { blacklistedBy: [left] }),
    })),
  );

// An account in Paris that made these listens
async function accountListening(
  artists,
  plays,
  { metricUsed = "number", blacklistedArtists = [] } = {},
) {
  const account = {
    _id: new queries.Types.ObjectId(),
    settings: { metricUsed, timezone: "Europe/Paris", blacklistedArtists },
  };
  await listened(account._id, artists, plays);
  return account;
}

// Listens of the song of the album at noon in Paris on each of these days
const atNoon = (album, ...days) =>
  days.map((day) => ({ album, at: `${day}T11:00:00Z` }));

describe("the releases of a period", { skip: withoutDatabase }, () => {
  const { getReleases } = queries ?? {};

  const shown = ({ count, items }) => ({
    count,
    items: items.map(({ id, listens, released, delay, album, artist }) => ({
      id,
      listens,
      released,
      delay,
      album: album.name,
      artist: artist.name,
    })),
  });

  it("are the albums and singles out in it and listened in it, ranked as the tops rank them, with their release delay", async () => {
    const artists = await catalog([
      { id: "spring-album", released: "2026-03-10" },
      { id: "spring-single", released: "2026-03-02", type: "single" },
      { id: "march-only", released: "2026-03" },
      { id: "year-only", released: "2026" },
      { id: "last-year", released: "2025-06-01" },
      { id: "april", released: "2026-04-02" },
      { id: "swapped", released: "2026-03-25" },
    ]);
    const account = await accountListening(artists, [
      ...atNoon("spring-album", "2026-03-12", "2026-03-13", "2026-03-20"),
      ...atNoon("spring-single", "2026-03-02", "2026-03-05"),
      ...atNoon("march-only", "2026-03-15"),
      ...atNoon("year-only", "2026-03-15"),
      ...atNoon("last-year", "2026-03-15", "2026-03-16"),
      ...atNoon("april", "2026-03-20"),
      // Heard before it came out: Spotify gave its song another album
      ...atNoon("swapped", "2026-03-20"),
    ]);

    const releases = await getReleases(account, ...march);

    assert.deepEqual(shown(releases), {
      count: 4,
      items: [
        {
          id: "spring-album",
          listens: 3,
          released: "2026-03-10",
          delay: 2,
          album: "spring-album",
          artist: "spring-album-artist",
        },
        {
          id: "spring-single",
          listens: 2,
          released: "2026-03-02",
          delay: 0,
          album: "spring-single",
          artist: "spring-single-artist",
        },
        {
          id: "march-only",
          listens: 1,
          released: "2026-03",
          delay: null,
          album: "march-only",
          artist: "march-only-artist",
        },
        {
          id: "swapped",
          listens: 1,
          released: "2026-03-25",
          delay: null,
          album: "swapped",
          artist: "swapped-artist",
        },
      ],
    });
  });

  it("count a release dated to the month only in a period that holds all of the month", async () => {
    const artists = await catalog([
      { id: "early-march", released: "2026-03-05" },
      { id: "some-day-of-march", released: "2026-03" },
    ]);
    const account = await accountListening(artists, [
      ...atNoon("early-march", "2026-03-10"),
      ...atNoon("some-day-of-march", "2026-03-10"),
    ]);
    const firstHalfOfMarch = [parisDay("2026-03-01"), parisDay("2026-03-16")];

    const releases = await getReleases(account, ...firstHalfOfMarch);

    assert.deepEqual(
      releases.items.map(({ id }) => id),
      ["early-march"],
    );
  });

  it("leave the delay unknown for a release out before the first listen of the account", async () => {
    const artists = await catalog([
      { id: "heard-early", released: "2026-02-20" },
      { id: "before-history", released: "2026-02-01" },
    ]);
    const account = await accountListening(artists, [
      ...atNoon("heard-early", "2026-02-25", "2026-03-03"),
      ...atNoon("before-history", "2026-02-14", "2026-02-15"),
    ]);
    const february = [parisDay("2026-02-01"), parisDay("2026-03-01")];

    const releases = await getReleases(account, ...february);

    assert.deepEqual(
      releases.items.map(({ id, delay }) => [id, delay]),
      [
        ["before-history", null],
        ["heard-early", 5],
      ],
    );
  });

  it("leave out the compilations, Various Artists, the blacklisted artists and the removed listens", async () => {
    const artists = await catalog([
      { id: "kept", released: "2026-03-03" },
      { id: "hits-of-2026", released: "2026-03-03", type: "compilation" },
      { id: "various", released: "2026-03-03", artist: VARIOUS_ARTISTS },
      { id: "shunned", released: "2026-03-03" },
      { id: "removed", released: "2026-03-03" },
    ]);
    const account = await accountListening(
      artists,
      [
        ...atNoon("kept", "2026-03-04"),
        ...atNoon("hits-of-2026", "2026-03-04"),
        ...atNoon("various", "2026-03-04"),
        { ...atNoon("shunned", "2026-03-04")[0], left: "artist" },
        { ...atNoon("removed", "2026-03-04")[0], left: "listen" },
      ],
      { blacklistedArtists: ["shunned-artist"] },
    );

    const releases = await getReleases(account, ...march);

    assert.deepEqual(
      releases.items.map(({ id }) => id),
      ["kept"],
    );
  });

  it("list the limit first, and count them all", async () => {
    const artists = await catalog([
      { id: "first", released: "2026-03-05" },
      { id: "second", released: "2026-03-06" },
    ]);
    const account = await accountListening(artists, [
      ...atNoon("first", "2026-03-07", "2026-03-08"),
      ...atNoon("second", "2026-03-07"),
    ]);

    const releases = await getReleases(account, ...march, 1);

    assert.equal(releases.count, 2);
    assert.deepEqual(
      releases.items.map(({ id }) => id),
      ["first"],
    );
  });
});

describe("the late discoveries of a period", { skip: withoutDatabase }, () => {
  const { getLateDiscoveries } = queries ?? {};

  const shown = ({ count, items }) => ({
    count,
    items: items.map(
      ({ id, listens, releaseYear, yearsLater, firstListenedOn, track }) => ({
        id,
        listens,
        releaseYear,
        yearsLater,
        firstListenedOn,
        name: track.name,
      }),
    ),
  });

  it("are the songs first heard in it, out 5 years or more before the year of their first listen", async () => {
    const artists = await catalog([
      { id: "classic", released: "1987-05-04" },
      { id: "five-years", released: "2021" },
      { id: "four-years", released: "2022-01-01" },
      { id: "known-classic", released: "1980" },
    ]);
    const account = await accountListening(artists, [
      ...atNoon("classic", "2026-03-03", "2026-03-04"),
      ...atNoon("five-years", "2026-03-05"),
      ...atNoon("four-years", "2026-03-05"),
      ...atNoon("known-classic", "2026-02-10", "2026-03-06"),
    ]);

    const late = await getLateDiscoveries(account, ...march);

    assert.deepEqual(shown(late), {
      count: 2,
      items: [
        {
          id: "classic-song",
          listens: 2,
          releaseYear: 1987,
          yearsLater: 39,
          firstListenedOn: "2026-03-03",
          name: "classic-song",
        },
        {
          id: "five-years-song",
          listens: 1,
          releaseYear: 2021,
          yearsLater: 5,
          firstListenedOn: "2026-03-05",
          name: "five-years-song",
        },
      ],
    });
  });

  it("date a song by its earliest version, and leave out the songs of unknown release", async () => {
    const artists = await catalog([
      { id: "remaster", released: "2024-09-01", merged: "1975-02-01" },
      { id: "undated", released: "" },
    ]);
    const account = await accountListening(artists, [
      ...atNoon("remaster", "2026-03-10"),
      ...atNoon("undated", "2026-03-10"),
    ]);

    const late = await getLateDiscoveries(account, ...march);

    assert.deepEqual(
      late.items.map(({ id, releaseYear }) => [id, releaseYear]),
      [["remaster-song", 1975]],
    );
  });

  it("list the limit first, and count them all", async () => {
    const artists = await catalog([
      { id: "old-a", released: "1990" },
      { id: "old-b", released: "1991" },
    ]);
    const account = await accountListening(artists, [
      ...atNoon("old-a", "2026-03-07", "2026-03-08"),
      ...atNoon("old-b", "2026-03-07"),
    ]);

    const late = await getLateDiscoveries(account, ...march, 1);

    assert.equal(late.count, 2);
    assert.deepEqual(
      late.items.map(({ id }) => id),
      ["old-a-song"],
    );
  });
});

describe(
  "the routes of the releases and the late discoveries",
  { skip: withoutDatabase },
  () => {
    const { Types, UserModel, createPrivateData, getPrivateData } =
      queries ?? {};

    let artists;
    before(async () => {
      await createPrivateData();
      artists = await catalog([
        { id: "route-album", released: "2026-03-10" },
        { id: "route-classic", released: "1979" },
      ]);
    });

    // The answer of a route to an account that listened to both in March,
    // the classic first, logged in
    async function answer(path) {
      const { jwtPrivateKey } = await getPrivateData();
      const user = await UserModel.create({
        username: "listener",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default", timezone: "Europe/Paris" },
      });
      await listened(user._id, artists, [
        ...atNoon("route-classic", "2026-03-09"),
        ...atNoon("route-album", "2026-03-11"),
      ]);
      const token = jwt.sign({ userId: user._id.toString() }, jwtPrivateKey);
      const [start, end] = march.map((date) => date.toISOString());
      const response = await fetch(
        `${url}${path}?start=${start}&end=${end}&limit=10`,
        {
          headers: { cookie: `token=${token}` },
          signal: AbortSignal.timeout(3000),
        },
      );
      return { status: response.status, body: await response.json() };
    }

    it("answer the releases of the period", async () => {
      const { status, body } = await answer("/spotify/discoveries/releases");

      assert.equal(status, 200);
      assert.deepEqual(
        body.items.map(({ id, released, delay }) => [id, released, delay]),
        [["route-album", "2026-03-10", 1]],
      );
    });

    it("answer the late discoveries of the period", async () => {
      const { status, body } = await answer("/spotify/discoveries/late");

      assert.equal(status, 200);
      assert.deepEqual(
        body.items.map(({ id, releaseYear }) => [id, releaseYear]),
        [["route-classic-song", 1979]],
      );
    });
  },
);
