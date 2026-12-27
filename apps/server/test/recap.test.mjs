import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// The numbered songs, artists, albums and genres go from 01 to 60.
const numbers = Array.from({ length: 60 }, (_, i) =>
  String(i + 1).padStart(2, "0"),
);

// The songs, each credited to its artists in the order Spotify names them.
const songs = {
  anthem: { album: "anthem-album", artists: ["old-artist"] },
  hit: { album: "hit-album", artists: ["new-artist"] },
  duet: { album: "hit-album", artists: ["new-artist", "old-artist"] },
  fling: { album: "fling-album", artists: ["fling-artist"] },
  banned: { album: "banned-album", artists: ["banned-artist"] },
  ...Object.fromEntries(
    numbers.map((n) => [
      `song-${n}`,
      { album: `album-${n}`, artists: [`artist-${n}`] },
    ]),
  ),
};

// The genres of each artist, none known for the one of the fling.
const genres = {
  "old-artist": ["rock", "indie"],
  "new-artist": ["pop"],
  "banned-artist": ["metal"],
  ...Object.fromEntries(numbers.map((n) => [`artist-${n}`, [`genre-${n}`]])),
};

// The release date of each album, none known for the others: the hit album
// out on the first day of the recap 2026, the anthem album the day before.
const releaseDates = {
  "hit-album": "2025-12-01",
  "anthem-album": "2025-11-30",
  "fling-album": "2026-05",
  "banned-album": "2026-02-01",
};

// The recap 2026 is open from 1 December 2026, midnight in Paris.
const afterRecap2026 = new Date("2026-12-18T12:00:00Z");

describe("a recap", { skip: withoutDatabase }, () => {
  const { AlbumModel, ArtistModel, InfosModel, TrackModel, Types } =
    queries ?? {};
  const { UserModel, deleteUser, generateRecap, getRecap } = queries ?? {};
  const { SpokenPlayModel, SpokenTitleModel } = queries ?? {};

  before(async () => {
    const artists = Object.values(songs).flatMap((song) => song.artists);
    await ArtistModel.insertMany(
      [...new Set(artists)].map((id) => ({
        id,
        name: id,
        images: [],
        genres: genres[id] ?? [],
      })),
    );
    const albums = new Map(
      Object.values(songs).map((song) => [song.album, song.artists[0]]),
    );
    await AlbumModel.insertMany(
      [...albums].map(([id, artist]) => ({
        id,
        name: id,
        artists: [artist],
        images: [],
        ...(releaseDates[id] && { release_date: releaseDates[id] }),
      })),
    );
    await TrackModel.insertMany(
      Object.entries(songs).map(([id, song]) => ({
        id,
        name: id,
        duration_ms: 180_000,
        ...song,
      })),
    );
  });

  // An account in Paris that played these songs at these instants, for 3
  // minutes unless told otherwise, its first listen the earliest of them.
  async function accountListening(
    plays,
    { blacklistedArtists = [], metricUsed = "number" } = {},
  ) {
    const account = {
      _id: new Types.ObjectId(),
      settings: {
        nbElements: 10,
        metricUsed,
        timezone: "Europe/Paris",
        blacklistedArtists,
      },
    };
    await addListens(account, plays);
    return account;
  }

  const blacklisted = (account, artist) =>
    artist === "banned-artist" ||
    account.settings.blacklistedArtists.includes(artist);

  async function addListens(account, plays) {
    await InfosModel.insertMany(
      plays.map(([name, at, durationMs = 180_000]) => {
        const { album, artists } = songs[name];
        return {
          owner: account._id,
          id: name,
          albumId: album,
          primaryArtistId: artists[0],
          artistIds: artists,
          durationMs,
          played_at: new Date(at),
          // As the server marks the listens of a blacklisted main artist
          ...(blacklisted(account, artists[0]) && {
            blacklistedBy: ["artist"],
          }),
        };
      }),
    );
    const first = new Date(Math.min(...plays.map(([, at]) => Date.parse(at))));
    if (!account.firstListenedAt || first < account.firstListenedAt) {
      account.firstListenedAt = first;
    }
  }

  // The anthem in March 2025, then the recap 2026, from 1 December 2025 in
  // Paris: the hit from its first minute to March, a duet, the anthem again,
  // a fling in May and a banned song, up to 30 November late at night.
  const twoYears = [
    ["anthem", "2025-03-01T12:00:00Z"],
    ["anthem", "2025-03-02T12:00:00Z"],
    ["anthem", "2025-03-03T12:00:00Z"],
    ["hit", "2025-11-30T23:30:00Z"],
    ["hit", "2026-01-05T12:00:00Z"],
    ["hit", "2026-01-06T12:00:00Z"],
    ["hit", "2026-01-07T12:00:00Z"],
    ["banned", "2026-02-01T12:00:00Z"],
    ["hit", "2026-03-01T12:00:00Z"],
    ["duet", "2026-03-01T13:00:00Z"],
    ["anthem", "2026-03-01T14:00:00Z"],
    ["fling", "2026-05-01T12:00:00Z"],
    ["fling", "2026-05-03T12:00:00Z"],
    ["anthem", "2026-11-30T22:30:00Z"],
    // 1 December 2026, in Paris: the recap 2027
    ["anthem", "2026-11-30T23:30:00Z"],
  ];

  const recapOf = async (plays) => {
    const account = await accountListening(plays);
    const { recap } = await getRecap(account, 2026, afterRecap2026);
    return recap;
  };

  it("counts the listens, the time, the songs and the artists of its recap year, beside the recap year before", async () => {
    const { totals, previous } = await recapOf(twoYears);

    const { listens, durationMs, songs: songCount, artists } = totals;
    assert.deepEqual(
      { listens, durationMs, songs: songCount, artists },
      { listens: 10, durationMs: 1_800_000, songs: 4, artists: 3 },
    );
    assert.deepEqual(previous, {
      listens: 3,
      durationMs: 540_000,
      songs: 1,
      artists: 1,
    });
  });

  it("ranks its best songs, artists and albums, each with its rank the recap year before", async () => {
    const { tops } = await recapOf(twoYears);

    const ranks = (items) =>
      items.map(({ id, rank, previousRank, count }) => [
        id,
        rank,
        previousRank,
        count,
      ]);
    assert.deepEqual(ranks(tops.songs), [
      ["hit", 1, null, 5],
      ["anthem", 2, 1, 2],
      ["fling", 3, null, 2],
      ["duet", 4, null, 1],
    ]);
    assert.deepEqual(ranks(tops.artists), [
      ["new-artist", 1, null, 6],
      ["old-artist", 2, 1, 3],
      ["fling-artist", 3, null, 2],
    ]);
    assert.deepEqual(ranks(tops.albums), [
      ["hit-album", 1, null, 6],
      ["anthem-album", 2, 1, 2],
      ["fling-album", 3, null, 2],
    ]);
    assert.equal(tops.songs[0].track.name, "hit");
    assert.equal(tops.artists[0].artist.name, "new-artist");
    assert.equal(tops.albums[0].album.name, "hit-album");
  });

  it("ranks the genres of the main artist of its listens, beside the recap year before", async () => {
    const recap = await recapOf(twoYears);

    assert.deepEqual(
      recap.tops.genres.map(({ id, rank, previousRank, count }) => [
        id,
        rank,
        previousRank,
        count,
      ]),
      [
        // The hit and the duet, whose main artist is the new one
        ["pop", 1, null, 6],
        ["indie", 2, 1, 2],
        ["rock", 3, 2, 2],
      ],
    );
    // The fling, 2 listens out of 10, has an artist without a genre
    assert.equal(recap.knownGenreShare, 0.8);
  });

  it("counts as new the songs and artists first heard in its recap year", async () => {
    const { totals } = await recapOf(twoYears);

    assert.deepEqual([totals.newSongs, totals.newArtists], [3, 2]);
  });

  it("keeps as discoveries the new ones still played 30 days after their first listen", async () => {
    const { discoveries } = await recapOf(twoYears);

    assert.deepEqual(
      discoveries.songs.map(({ id, listens }) => [id, listens]),
      [["hit", 5]],
    );
    assert.deepEqual(
      discoveries.artists.map(({ id, listens }) => [id, listens]),
      [["new-artist", 6]],
    );
    // 30 November at 23:30 in UTC, 1 December in Paris
    assert.equal(discoveries.songs[0].firstListenedOn, "2025-12-01");
    assert.equal(discoveries.songs[0].track.name, "hit");
    assert.equal(discoveries.artists[0].artist.name, "new-artist");
  });

  // An instant of the day, that many minutes after noon in UTC
  const afterNoon = (day, minutes) =>
    new Date(Date.parse(`${day}T12:00:00Z`) + minutes * 60_000).toISOString();

  // The numbered songs 01 to 10 in March 2025, the first played 10 times down
  // to the tenth once. In the recap 2026: the first 3 times, the 11th to the
  // 59th twice, 2 months apart, and the second once.
  const manySongs = [
    ...numbers
      .slice(0, 10)
      .flatMap((n, i) =>
        Array.from({ length: 10 - i }, (_, minute) => [
          `song-${n}`,
          afterNoon(`2025-03-${n}`, minute),
        ]),
      ),
    ...[0, 1, 2].map((minute) => ["song-01", afterNoon("2026-01-04", minute)]),
    ...numbers.slice(10, 59).flatMap((n, i) => [
      [`song-${n}`, afterNoon("2026-01-05", i)],
      [`song-${n}`, afterNoon("2026-03-05", i)],
    ]),
    ["song-02", afterNoon("2026-01-04", 10)],
  ];

  it("ranks up to 50 songs, artists and albums, beside the items of the top 10 the recap year before that left them", async () => {
    const { tops, leftTops } = await recapOf(manySongs);

    const kinds = { songs: "song", artists: "artist", albums: "album" };
    for (const [kind, prefix] of Object.entries(kinds)) {
      const top = tops[kind].map(({ id, rank, previousRank, count }) => [
        id,
        rank,
        previousRank,
        count,
      ]);
      assert.equal(top.length, 50);
      assert.deepEqual(
        [top[0], top[1], top[49]],
        [
          [`${prefix}-01`, 1, 1, 3],
          [`${prefix}-11`, 2, null, 2],
          [`${prefix}-59`, 50, null, 2],
        ],
      );
      // The second, 51st, then those not played since
      assert.deepEqual(
        leftTops[kind].map(({ id, previousRank, rank }) => [
          id,
          previousRank,
          rank,
        ]),
        [
          [`${prefix}-02`, 2, 51],
          ...numbers
            .slice(2, 10)
            .map((n, i) => [`${prefix}-${n}`, i + 3, null]),
        ],
      );
    }
    assert.equal(leftTops.songs[0].track.name, "song-02");
    assert.equal(leftTops.artists[0].artist.name, "artist-02");
    assert.equal(leftTops.albums[0].album.name, "album-02");
    assert.equal(tops.genres.length, 5);
  });

  it("keeps all its discoveries", async () => {
    const { totals, discoveries } = await recapOf(manySongs);

    // The 11th to the 59th, played again 2 months after their first listen
    const kept = numbers.slice(10, 59);
    assert.equal(totals.newSongs, 49);
    assert.deepEqual(
      discoveries.songs.map(({ id }) => id),
      kept.map((n) => `song-${n}`),
    );
    assert.deepEqual(
      discoveries.artists.map(({ id }) => id),
      kept.map((n) => `artist-${n}`),
    );
  });

  // A hook of the song, and a deep dive into its artist: 4 listens a week for
  // the 3 weeks from a Monday, in the afternoon in Paris
  const hookFrom = (song, monday) =>
    [0, 7, 14].flatMap((days) =>
      [0, 5, 10, 15].map((minutes) => [
        song,
        afterNoon(monday, days * 24 * 60 + minutes),
      ]),
    );

  it("keeps all the songs hooked and the artists dove into from its first day to its last", async () => {
    const { hooks, deepDives } = await recapOf([
      // A deep dive needs half a year of listening before it
      ["anthem", "2025-03-01T12:00:00Z"],
      // The Monday before 1 December 2025, in the recap 2025
      ...hookFrom("song-01", "2025-11-24"),
      ...numbers
        .slice(1, 6)
        .flatMap((n) => hookFrom(`song-${n}`, "2025-12-01")),
      // 30 November 2026, the last day of the recap 2026
      ...hookFrom("song-07", "2026-11-30"),
      // 7 December 2026, in the recap 2027: 6 listens a week up to now
      ...[0, 7].flatMap((days) =>
        [0, 5, 10, 15, 20, 25].map((minutes) => [
          "song-08",
          afterNoon("2026-12-07", days * 24 * 60 + minutes),
        ]),
      ),
    ]);

    const starts = [
      ...numbers.slice(1, 6).map((n) => [n, "2025-12-01"]),
      ["07", "2026-11-30"],
    ];
    assert.deepEqual(
      hooks.map(({ id, start }) => [id, start]),
      starts.map(([n, start]) => [`song-${n}`, start]),
    );
    assert.deepEqual(
      deepDives.map(({ id, start }) => [id, start]),
      starts.map(([n, start]) => [`artist-${n}`, start]),
    );
    assert.equal(hooks[0].track.name, "song-02");
    assert.equal(deepDives[0].artist.name, "artist-02");
  });

  it("keeps the releases out in its recap year and listened to in it", async () => {
    const { releases } = await recapOf(twoYears);

    // Not the anthem album, out the day before, nor the album of the banned
    // artist, whose listens are left out
    assert.deepEqual(
      releases.map(({ id, released, listens }) => [id, released, listens]),
      [
        ["hit-album", "2025-12-01", 6],
        ["fling-album", "2026-05", 2],
      ],
    );
    assert.equal(releases[0].album.name, "hit-album");
  });

  it("spreads its time over its months, from December to November in the time zone of the statistics", async () => {
    const { months } = await recapOf(twoYears);

    assert.deepEqual(
      months.map(({ year, month, listens }) => [year, month, listens]),
      [
        [2025, 12, 1],
        [2026, 1, 3],
        [2026, 2, 0],
        [2026, 3, 3],
        [2026, 4, 0],
        [2026, 5, 2],
        [2026, 6, 0],
        [2026, 7, 0],
        [2026, 8, 0],
        [2026, 9, 0],
        [2026, 10, 0],
        [2026, 11, 1],
      ],
    );
  });

  it("finds its busiest day, its longest streak of days and its hour most listened", async () => {
    const { busiestDay, longestStreak, goldenHour } = await recapOf(twoYears);

    assert.deepEqual(busiestDay, {
      date: "2026-03-01",
      listens: 3,
      durationMs: 540_000,
    });
    assert.deepEqual(longestStreak, {
      days: 3,
      start: "2026-01-05",
      end: "2026-01-07",
    });
    // 13:00 in Paris: noon in UTC in winter
    assert.deepEqual(goldenHour, {
      hour: 13,
      listens: 4,
      durationMs: 720_000,
      share: 0.4,
    });
  });

  it("counts a listen played on the stroke of midnight, 1 December, in the recap year that starts then", async () => {
    // Midnight in Paris, 1 December 2025
    const { totals, previous, discoveries, releases } = await recapOf([
      ["hit", "2025-11-30T23:00:00.000Z"],
      ["hit", "2026-01-05T12:00:00Z"],
    ]);

    assert.deepEqual([totals.listens, totals.newSongs], [2, 1]);
    assert.equal(previous, null);
    assert.deepEqual(
      discoveries.songs.map(({ id, listens }) => [id, listens]),
      [["hit", 2]],
    );
    assert.deepEqual(
      releases.map(({ id, listens }) => [id, listens]),
      [["hit-album", 2]],
    );
  });

  it("finds its busiest day and its hour most listened by the measure of the account, as its tops", async () => {
    // Two short listens at 9:00 on 5 January, a long one at 21:00 the next day
    const plays = [
      ["hit", "2026-01-05T08:00:00Z", 60_000],
      ["hit", "2026-01-05T08:30:00Z", 60_000],
      ["anthem", "2026-01-06T20:00:00Z", 600_000],
    ];
    const moments = async (metricUsed) => {
      const account = await accountListening(plays, { metricUsed });
      const { recap } = await getRecap(account, 2026, afterRecap2026);
      return {
        rankedBy: recap.rankedBy,
        top: recap.tops.songs[0].id,
        topGenre: recap.tops.genres[0].id,
        busiestDay: recap.busiestDay.date,
        goldenHour: recap.goldenHour.hour,
        share: recap.goldenHour.share,
      };
    };

    assert.deepEqual(await moments("number"), {
      rankedBy: "number",
      top: "hit",
      topGenre: "pop",
      busiestDay: "2026-01-05",
      goldenHour: 9,
      share: 2 / 3,
    });
    assert.deepEqual(await moments("duration"), {
      rankedBy: "duration",
      top: "anthem",
      topGenre: "indie",
      busiestDay: "2026-01-06",
      goldenHour: 21,
      share: 600_000 / 720_000,
    });
  });

  it("has no recap year before to compare to when nothing was played then", async () => {
    const { previous, tops } = await recapOf([
      ["hit", "2026-01-05T12:00:00Z"],
      ["anthem", "2026-01-06T12:00:00Z"],
    ]);

    assert.equal(previous, null);
    assert.deepEqual(
      tops.songs.map(({ previousRank }) => previousRank),
      [null, null],
    );
  });

  it("leaves out the listens of a blacklisted artist, even featured", async () => {
    const account = await accountListening(
      [
        ["anthem", "2026-01-05T12:00:00Z"],
        ["duet", "2026-01-06T12:00:00Z"],
        ["hit", "2026-01-07T12:00:00Z"],
        ["hit", "2026-03-07T12:00:00Z"],
      ],
      { blacklistedArtists: ["old-artist"] },
    );

    const { recap } = await getRecap(account, 2026, afterRecap2026);

    assert.deepEqual(
      recap.tops.artists.map(({ id }) => id),
      ["new-artist"],
    );
    assert.equal(recap.totals.artists, 1);
    assert.deepEqual(
      recap.discoveries.artists.map(({ id }) => id),
      ["new-artist"],
    );
  });

  it("is refused before 1 December, midnight in the time zone of the statistics", async () => {
    const account = await accountListening(twoYears);

    await assert.rejects(
      getRecap(account, 2026, new Date("2026-11-30T22:59:00Z")),
      { code: "RECAP_NOT_OPEN" },
    );
    await assert.rejects(
      generateRecap(account, 2026, new Date("2026-11-30T22:59:00Z")),
      { code: "RECAP_NOT_OPEN" },
    );
  });

  it("is refused for a recap year before the first listen", async () => {
    const account = await accountListening(twoYears);

    await assert.rejects(getRecap(account, 2024, afterRecap2026), {
      code: "RECAP_NOT_OPEN",
    });
  });

  it("stays as generated until it is generated again", async () => {
    const account = await accountListening([
      ["hit", "2026-01-05T12:00:00Z"],
      ["hit", "2026-01-06T12:00:00Z"],
    ]);
    const first = await getRecap(account, 2026, afterRecap2026);

    await addListens(account, [["anthem", "2026-02-01T12:00:00Z"]]);
    const again = await getRecap(account, 2026, afterRecap2026);
    const generated = await generateRecap(account, 2026, afterRecap2026);

    assert.equal(again.recap.totals.listens, 2);
    assert.deepEqual(again.generatedAt, first.generatedAt);
    assert.equal(generated.recap.totals.listens, 3);
  });

  // Each play lasts these minutes, and ends at this instant.
  const addSpoken = (account, kind, plays) =>
    SpokenPlayModel.insertMany(
      plays.map(([title, part, at, minutes]) => ({
        owner: account._id,
        kind,
        title,
        part,
        playedAt: new Date(at),
        playedMs: minutes * 60_000,
      })),
    );

  it("tells the podcasts and the audiobooks of its recap year, apart from its listens", async () => {
    const account = await accountListening(twoYears);
    const images = [{ url: "talk-cover", width: 640, height: 640 }];
    await SpokenTitleModel.create({
      kind: "podcast",
      name: "Talk",
      spotifyId: "talk",
      images,
    });
    await addSpoken(account, "podcast", [
      // The day before the recap year, then its first instant, in Paris
      ["Talk", "Before", "2025-11-30T22:59:00Z", 90],
      ["Talk", "Pilot", "2025-11-30T23:00:00Z", 10],
      ["Talk", "Pilot", "2026-01-06T12:00:00Z", 20],
      ["Talk", "Second", "2026-01-07T12:00:00Z", 15],
      ["Stories", "Long", "2026-11-30T22:59:00Z", 60],
      ["Stories", "After", "2026-11-30T23:00:00Z", 90],
    ]);

    const { recap } = await getRecap(account, 2026, afterRecap2026);

    assert.deepEqual(recap.spoken, {
      podcast: {
        durationMs: 105 * 60_000,
        parts: 3,
        top: [
          { name: "Stories", images: [], durationMs: 60 * 60_000, parts: 1 },
          { name: "Talk", images, durationMs: 45 * 60_000, parts: 2 },
        ],
      },
      audiobook: { durationMs: 0, parts: 0, top: [] },
    });
    assert.equal(recap.totals.listens, 10);
    assert.equal(recap.totals.durationMs, 1_800_000);
  });

  it("keeps the podcasts as it counted them until it is generated again", async () => {
    const account = await accountListening(twoYears);
    await getRecap(account, 2026, afterRecap2026);
    await addSpoken(
      account,
      "podcast",
      numbers.map((n) => [`podcast-${n}`, "Pilot", "2026-01-06T12:00:00Z", 1]),
    );

    const again = await getRecap(account, 2026, afterRecap2026);
    const generated = await generateRecap(account, 2026, afterRecap2026);

    assert.equal(again.recap.spoken.podcast.parts, 0);
    // All counted, the first 50 listed, as the tops
    assert.equal(generated.recap.spoken.podcast.parts, 60);
    assert.equal(generated.recap.spoken.podcast.top.length, 50);
  });

  it("goes with its account", async () => {
    const user = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default", timezone: "Europe/Paris" },
      firstListenedAt: new Date("2026-01-05T12:00:00Z"),
    });
    await addListens(user, [["hit", "2026-01-05T12:00:00Z"]]);
    await getRecap(user, 2026, afterRecap2026);

    await deleteUser(user._id.toString());

    // A new account under the same id starts without the recap of the other
    await addListens(user, [["anthem", "2026-01-06T12:00:00Z"]]);
    const { recap } = await getRecap(user, 2026, afterRecap2026);
    assert.deepEqual(
      recap.tops.songs.map(({ id }) => id),
      ["anthem"],
    );
  });
});
