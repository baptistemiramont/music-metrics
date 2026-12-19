import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

// The albums, each released on its date by its artist: a single of 1975 and
// the best of that put it back out in 2010, and an album without a known date.
const albums = {
  "single-1975": ["1975-06-01", "seventies-band"],
  "best-of-2010": ["2010", "seventies-band"],
  "album-1994": ["1994-03", "nineties-band"],
  "album-2021": ["2021-05-07", "new-singer"],
  "undated-album": ["0000", "unknown-artist"],
  "local-album": ["", "unknown-artist"],
};

// The versions, each on its album and credited to its artists in the order
// Spotify names them: the single was merged into the version of the best of.
const versions = {
  classic: { album: "best-of-2010", artists: ["seventies-band"] },
  "classic-single": {
    album: "single-1975",
    artists: ["seventies-band"],
    mergedInto: "classic",
  },
  grunge: { album: "album-1994", artists: ["nineties-band"] },
  hit: { album: "album-2021", artists: ["new-singer", "nineties-band"] },
  garage: { album: "album-1994", artists: ["garage-band"] },
  pub: { album: "album-1994", artists: ["pub-band"] },
  mystery: { album: "undated-album", artists: ["unknown-artist"] },
  demo: { album: "local-album", artists: ["unknown-artist"] },
};

// The genres of each artist, none known for the unknown one.
const genres = {
  "seventies-band": ["rock", "soul"],
  "nineties-band": ["rock"],
  "new-singer": ["pop"],
  "garage-band": ["rock"],
  "pub-band": ["rock"],
};

const start = new Date("2026-01-01T00:00:00Z");
const end = new Date("2026-03-01T00:00:00Z");

describe("the taste of a period", { skip: withoutDatabase }, () => {
  const { AlbumModel, ArtistModel, InfosModel, TrackModel, Types } =
    queries ?? {};
  const { getGenres, getReleaseYearList, getReleaseYearsPer } = queries ?? {};

  before(async () => {
    const credited = Object.values(versions).flatMap(
      (version) => version.artists,
    );
    await ArtistModel.insertMany(
      [...new Set(credited)].map((id) => ({
        id,
        name: id,
        images: [],
        genres: genres[id] ?? [],
      })),
    );
    await AlbumModel.insertMany(
      Object.entries(albums).map(([id, [release_date, artist]]) => ({
        id,
        name: id,
        artists: [artist],
        images: [],
        release_date,
      })),
    );
    await TrackModel.insertMany(
      Object.entries(versions).map(([id, version]) => ({
        id,
        name: id,
        duration_ms: 180_000,
        ...version,
      })),
    );
  });

  // An account in Paris that played these versions at these instants, for 3
  // minutes unless told otherwise. The listens point to the version their
  // song is counted under, and keep the album they were played from.
  async function accountListening(plays, { metricUsed = "number" } = {}) {
    const account = {
      _id: new Types.ObjectId(),
      settings: {
        nbElements: 10,
        metricUsed,
        timezone: "Europe/Paris",
        blacklistedArtists: [],
      },
    };
    await InfosModel.insertMany(
      plays.map(([name, at, durationMs = 180_000]) => {
        const { album, artists, mergedInto } = versions[name];
        return {
          owner: account._id,
          id: mergedInto ?? name,
          albumId: album,
          primaryArtistId: artists[0],
          artistIds: artists,
          durationMs,
          played_at: new Date(at),
        };
      }),
    );
    return account;
  }

  // The classic played from the best of and from the single, the grunge and
  // the hit, a few others once or twice, and 2 songs without a release year.
  // The listen of 31 January at 23:30 UTC is played on 1 February in Paris.
  const twoMonths = [
    ["classic", "2026-01-05T12:00:00Z", 600_000],
    ["classic", "2026-01-06T12:00:00Z", 600_000],
    ["classic-single", "2026-01-07T12:00:00Z", 600_000],
    ["grunge", "2026-01-08T12:00:00Z"],
    ["grunge", "2026-01-09T12:00:00Z"],
    ["garage", "2026-01-10T12:00:00Z"],
    ["garage", "2026-01-11T12:00:00Z"],
    ["pub", "2026-01-12T12:00:00Z"],
    ["grunge", "2026-01-31T23:30:00Z"],
    ["grunge", "2026-02-02T12:00:00Z"],
    ["hit", "2026-02-03T12:00:00Z", 120_000],
    ["hit", "2026-02-04T12:00:00Z", 120_000],
    ["hit", "2026-02-05T12:00:00Z", 120_000],
    ["hit", "2026-02-06T12:00:00Z", 120_000],
    ["mystery", "2026-02-07T12:00:00Z"],
    ["demo", "2026-02-08T12:00:00Z"],
  ];

  const yearsOf = (step) =>
    step.years.map(({ year, count, duration_ms }) => [
      year,
      count,
      duration_ms,
    ]);

  describe("its release years", () => {
    it("count a listen for the year its song first came out, whatever version was played", async () => {
      const account = await accountListening(twoMonths);

      const [period] = await getReleaseYearsPer(account, start, end, "all");

      assert.equal(period._id, null);
      assert.deepEqual(yearsOf(period), [
        [1975, 3, 1_800_000],
        [1994, 7, 1_260_000],
        [2021, 4, 480_000],
      ]);
    });

    it("are split by step, in the time zone of the account", async () => {
      const account = await accountListening(twoMonths);

      const months = await getReleaseYearsPer(account, start, end, "month");

      assert.deepEqual(
        months.map((step) => [step._id, yearsOf(step)]),
        [
          [
            { year: 2026, month: 1 },
            [
              [1975, 3, 1_800_000],
              [1994, 5, 900_000],
            ],
          ],
          [
            { year: 2026, month: 2 },
            [
              [1994, 2, 360_000],
              [2021, 4, 480_000],
            ],
          ],
        ],
      );
    });
  });

  describe("a release year opened", () => {
    it("lists the songs that first came out that year, whatever version was played, ranked as the tops rank them, the limit first, and counts them", async () => {
      const account = await accountListening(twoMonths);

      const songs = await getReleaseYearList(
        account,
        start,
        end,
        1994,
        "songs",
        2,
      );
      const classics = await getReleaseYearList(
        account,
        start,
        end,
        1975,
        "songs",
      );
      const reissued = await getReleaseYearList(
        account,
        start,
        end,
        2010,
        "songs",
      );

      assert.equal(songs.count, 3);
      assert.deepEqual(
        songs.items.map(({ id, listens, durationMs, track }) => [
          id,
          listens,
          durationMs,
          track.name,
        ]),
        [
          ["grunge", 4, 720_000, "grunge"],
          ["garage", 2, 360_000, "garage"],
        ],
      );
      assert.deepEqual(
        classics.items.map(({ id, listens }) => [id, listens]),
        [["classic", 3]],
      );
      assert.deepEqual(reissued, { count: 0, items: [] });
    });

    it("lists the albums released that year by their own release date, with their main artist", async () => {
      const account = await accountListening(twoMonths);
      const albumsOf = async (year) =>
        (
          await getReleaseYearList(account, start, end, year, "albums")
        ).items.map(({ id, listens, album, artist }) => [
          id,
          listens,
          album.name,
          artist.id,
        ]);

      assert.deepEqual(await albumsOf(1975), [
        ["single-1975", 1, "single-1975", "seventies-band"],
      ]);
      assert.deepEqual(await albumsOf(2010), [
        ["best-of-2010", 2, "best-of-2010", "seventies-band"],
      ]);
      assert.deepEqual(await albumsOf(1994), [
        ["album-1994", 7, "album-1994", "nineties-band"],
      ]);
    });

    it("ranks them by their listening time when the account measures it", async () => {
      const account = await accountListening(
        [
          ["grunge", "2026-01-08T12:00:00Z"],
          ["grunge", "2026-01-09T12:00:00Z"],
          ["garage", "2026-01-10T12:00:00Z", 1_200_000],
        ],
        { metricUsed: "duration" },
      );

      const songs = await getReleaseYearList(
        account,
        start,
        end,
        1994,
        "songs",
      );

      assert.deepEqual(
        songs.items.map(({ id }) => id),
        ["garage", "grunge"],
      );
    });
  });

  describe("its genres", () => {
    it("count each listen for the genres of its main artist, beside the listens of the period", async () => {
      const account = await accountListening(twoMonths);

      const result = await getGenres(account, start, end, 10);

      assert.deepEqual(result.listened, { count: 16, duration_ms: 3_900_000 });
      assert.deepEqual(result.known, { count: 14, duration_ms: 3_540_000 });
      assert.deepEqual(
        result.genres.map(({ genre, rank, count, duration_ms }) => [
          genre,
          rank,
          count,
          duration_ms,
        ]),
        [
          ["rock", 1, 10, 3_060_000],
          ["pop", 2, 4, 480_000],
          ["soul", 3, 3, 1_800_000],
        ],
      );
    });

    it("are counted, the limit first", async () => {
      const account = await accountListening(twoMonths);

      const result = await getGenres(account, start, end, 2);

      assert.equal(result.count, 3);
      assert.deepEqual(
        result.genres.map(({ genre }) => genre),
        ["rock", "pop"],
      );
    });

    it("are all given without a number of them, for the menu that narrows a list", async () => {
      const account = await accountListening(twoMonths);

      const { genres: ranked } = await getGenres(account, start, end);

      assert.deepEqual(
        ranked.map(({ genre }) => genre),
        ["rock", "pop", "soul"],
      );
    });

    it("name the 3 artists of each genre the most listened to, with the listens they count", async () => {
      const account = await accountListening(twoMonths);

      const { genres: ranked } = await getGenres(account, start, end, 10);

      const rock = ranked.find(({ genre }) => genre === "rock");
      assert.deepEqual(
        rock.artists.map(({ artist, count }) => [
          artist.id,
          artist.name,
          count,
        ]),
        [
          ["nineties-band", "nineties-band", 4],
          ["seventies-band", "seventies-band", 3],
          ["garage-band", "garage-band", 2],
        ],
      );
    });

    it("are ranked by their listening time when the account measures it", async () => {
      const account = await accountListening(twoMonths, {
        metricUsed: "duration",
      });

      const { genres: ranked } = await getGenres(account, start, end, 2);

      assert.deepEqual(
        ranked.map(({ genre, rank }) => [genre, rank]),
        [
          ["rock", 1],
          ["soul", 2],
        ],
      );
      assert.deepEqual(
        ranked[0].artists.map(({ artist }) => artist.id),
        ["seventies-band", "nineties-band", "garage-band"],
      );
    });
  });

  describe("its routes", () => {
    const { UserModel, createPrivateData, getPrivateData } = queries ?? {};

    before(() => createPrivateData());

    it("answer a release year opened, no list that is none, and the genres counted", async () => {
      const { jwtPrivateKey } = await getPrivateData();
      const user = await UserModel.create({
        username: "tasteful",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default", timezone: "Europe/Paris" },
      });
      const { _id } = await accountListening(twoMonths);
      await InfosModel.updateMany({ owner: _id }, { owner: user._id });
      const token = jwt.sign({ userId: user._id.toString() }, jwtPrivateKey);
      const period = `start=${start.toISOString()}&end=${end.toISOString()}`;
      const answer = (path) =>
        fetch(`${url}/spotify/taste/${path}`, {
          headers: { cookie: `token=${token}` },
          signal: AbortSignal.timeout(3000),
        });

      const songs = await answer(`release_years/1994/songs?${period}&limit=1`);
      const none = await answer(`release_years/1994/genres?${period}`);
      const genresAnswer = await answer(`genres?${period}&limit=1`);

      assert.equal(songs.status, 200);
      const { count, items } = await songs.json();
      assert.deepEqual([count, items.map(({ id }) => id)], [3, ["grunge"]]);
      assert.equal(none.status, 400);
      assert.equal(genresAnswer.status, 200);
      const genresOf = await genresAnswer.json();
      assert.deepEqual(
        [genresOf.count, genresOf.genres.map(({ genre }) => genre)],
        [3, ["rock"]],
      );
    });
  });
});
