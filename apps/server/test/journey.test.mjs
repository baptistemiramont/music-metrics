import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

const MINUTE = 60_000;
const NOW = new Date("2025-12-01T12:00:00Z");

// Stored once whatever the number of tests declaring them
const upserted = (model, documents) =>
  model.bulkWrite(
    documents.map((document) => ({
      updateOne: {
        filter: { id: document.id },
        update: { $set: document },
        upsert: true,
      },
    })),
  );

// The artists with their genres, then the songs with their credited artists,
// each on an album of its own named after it, led by its main artist
async function catalog({ artists = {}, songs = {} }) {
  const { AlbumModel, ArtistModel, TrackModel } = queries;
  await upserted(
    ArtistModel,
    Object.entries(artists).map(([id, genres]) => ({
      id,
      name: id,
      images: [],
      genres,
    })),
  );
  await upserted(
    AlbumModel,
    Object.entries(songs).map(([song, credits]) => ({
      id: `${song}-album`,
      name: song,
      artists: [credits[0]],
      images: [],
    })),
  );
  await upserted(
    TrackModel,
    Object.entries(songs).map(([song, credits]) => ({
      id: song,
      name: song,
      duration_ms: 3 * MINUTE,
      album: `${song}-album`,
      artists: credits,
    })),
  );
}

// An account in Paris that played these listens: the song, its credited
// artists and the instant, 3 minutes each unless told otherwise, on the
// song's own album unless told otherwise. A listen can be removed or by a
// blacklisted artist.
async function accountListening(
  plays,
  { metricUsed = "number", blacklistedArtists = [] } = {},
) {
  const { InfosModel, Types } = queries;
  const account = {
    _id: new Types.ObjectId(),
    firstListenedAt: new Date(
      Math.min(...plays.map(({ at }) => Date.parse(at))),
    ),
    settings: { metricUsed, timezone: "Europe/Paris", blacklistedArtists },
  };
  await InfosModel.insertMany(
    plays.map(({ song, artists, at, ms = 3 * MINUTE, left, album }) => ({
      owner: account._id,
      id: song,
      albumId: album ?? `${song}-album`,
      primaryArtistId: artists[0],
      artistIds: artists,
      durationMs: ms,
      played_at: new Date(at),
      ...(left && { blacklistedBy: [left] }),
    })),
  );
  return account;
}

// count listens of the song, one a day at noon from the first of the month
const listensIn = (month, count, song, artists) =>
  Array.from({ length: count }, (_, i) => ({
    song,
    artists,
    at: `${month}-${String(i + 1).padStart(2, "0")}T11:00:00Z`,
  }));

describe("the eras of the whole history", { skip: withoutDatabase }, () => {
  const { getEras } = queries ?? {};

  it("are the months an artist or a genre led, with the songs and the artists that led them", async () => {
    await catalog({
      // Their genres the most voted first
      artists: { band: ["indie", "dream pop"], crooner: ["pop"] },
      songs: { hit: ["band"], "b-side": ["band"], ballad: ["crooner"] },
    });
    const account = await accountListening(
      ["2025-01", "2025-02", "2025-03"].flatMap((month) => [
        ...listensIn(month, 15, "hit", ["band"]),
        ...listensIn(month, 5, "b-side", ["band"]),
        ...listensIn(month, 10, "ballad", ["crooner"]),
      ]),
    );
    const eras = await getEras(account, NOW);

    assert.equal(eras.first, "2025-01");
    assert.equal(eras.last, "2025-03");
    assert.deepEqual(
      eras.artists.map(({ from, to, plays, total, artist, song }) => ({
        from,
        to,
        plays,
        total,
        artist: artist.id,
        song: song.track.id,
      })),
      [
        {
          from: "2025-01",
          to: "2025-03",
          plays: 60,
          total: 90,
          artist: "band",
          song: "hit",
        },
      ],
    );
    assert.deepEqual(
      eras.genres.map(({ from, to, plays, total, genre, artists }) => ({
        from,
        to,
        plays,
        total,
        genre,
        artists: artists.map(({ id }) => id),
      })),
      [
        {
          from: "2025-01",
          to: "2025-03",
          plays: 60,
          total: 90,
          genre: "indie",
          artists: ["band"],
        },
      ],
    );
  });

  // A guest on the songs of 3 rock bands, 10 listens of each song a month
  const guestListening = (options) =>
    accountListening(
      ["2025-01", "2025-02", "2025-03"].flatMap((month) => [
        ...listensIn(month, 10, "a", ["one", "guest"]),
        ...listensIn(month, 10, "b", ["two", "guest"]),
        ...listensIn(month, 10, "c", ["three", "guest"]),
      ]),
      options,
    );
  const guestCatalog = () =>
    catalog({
      artists: {
        guest: ["jazz"],
        one: ["rock", "blues"],
        two: ["rock"],
        three: ["rock", "punk"],
      },
      songs: {
        a: ["one", "guest"],
        b: ["two", "guest"],
        c: ["three", "guest"],
      },
    });

  it("count a featured artist for the artists, and only the genre most voted for the main artist", async () => {
    await guestCatalog();
    const eras = await getEras(await guestListening(), NOW);

    assert.deepEqual(
      eras.artists.map(({ artist, plays, total }) => [artist.id, plays, total]),
      [["guest", 90, 90]],
    );
    assert.deepEqual(
      eras.genres.map(({ genre, plays, artists }) => [
        genre,
        plays,
        artists.map(({ id }) => id),
      ]),
      [["rock", 90, ["one", "three", "two"]]],
    );
  });

  it("never let a blacklisted artist lead, even featured", async () => {
    await guestCatalog();
    const eras = await getEras(
      await guestListening({ blacklistedArtists: ["guest"] }),
      NOW,
    );

    assert.deepEqual(eras.artists, []);
    assert.equal(eras.genres.length, 1);
  });

  it("are none before the first listen", async () => {
    const account = await accountListening([]);

    assert.deepEqual(await getEras(account, NOW), {
      today: "2025-12-01",
      first: null,
      last: null,
      artists: [],
      genres: [],
    });
  });
});

// count listens of the song, one a day at noon from the day
const listensFrom = (day, count, song, artists) =>
  Array.from({ length: count }, (_, i) => ({
    song,
    artists,
    at: new Date(Date.parse(`${day}T11:00:00Z`) + i * 86_400_000),
  }));

const forgotten = ({ count, items }) => ({
  count,
  items: items.map(({ id, listens, lastHeardOn, mostIn }) => ({
    id,
    listens,
    lastHeardOn,
    mostIn,
  })),
});

describe("the forgotten favorites", { skip: withoutDatabase }, () => {
  const { getForgottenFavorites } = queries ?? {};

  it("are the songs heard 10 times at least and not for the time chosen, ranked as the tops rank them", async () => {
    await catalog({
      artists: { singer: [] },
      songs: {
        faded: ["singer"],
        anthem: ["singer"],
        nine: ["singer"],
        fresh: ["singer"],
        almost: ["singer"],
      },
    });
    const account = await accountListening([
      ...listensFrom("2025-01-01", 10, "faded", ["singer"]),
      ...listensFrom("2024-03-30", 14, "anthem", ["singer"]),
      ...listensFrom("2024-05-01", 9, "nine", ["singer"]),
      ...listensFrom("2025-11-10", 12, "fresh", ["singer"]),
      // The last on 3 June, 181 days before
      ...listensFrom("2025-05-25", 10, "almost", ["singer"]),
    ]);

    assert.deepEqual(
      forgotten(await getForgottenFavorites(account, "songs", "6m", NOW)),
      {
        count: 2,
        items: [
          {
            id: "anthem",
            listens: 14,
            lastHeardOn: "2024-04-12",
            mostIn: "2024-04",
          },
          {
            id: "faded",
            listens: 10,
            lastHeardOn: "2025-01-10",
            mostIn: "2025-01",
          },
        ],
      },
    );
    const quietFor3Months = await getForgottenFavorites(
      account,
      "songs",
      "3m",
      NOW,
      1,
    );
    assert.equal(quietFor3Months.count, 3);
    assert.deepEqual(
      quietFor3Months.items.map(({ id, track }) => [id, track.name]),
      [["anthem", "anthem"]],
    );
  });

  it("are the artists credited on 10 listens at least, featured or not, but the blacklisted ones", async () => {
    await catalog({
      artists: { lead: [], featured: [], banned: [] },
      songs: { duet: ["lead", "featured"], trio: ["lead", "banned"] },
    });
    const account = await accountListening(
      [
        ...listensFrom("2025-01-01", 6, "duet", ["lead", "featured"]),
        ...listensFrom("2025-02-01", 6, "duet", ["lead", "featured"]),
        ...listensFrom("2025-03-01", 10, "trio", ["lead", "banned"]),
      ],
      { blacklistedArtists: ["banned"] },
    );

    assert.deepEqual(
      forgotten(await getForgottenFavorites(account, "artists", "6m", NOW)),
      {
        count: 2,
        items: [
          {
            id: "lead",
            listens: 22,
            lastHeardOn: "2025-03-10",
            mostIn: "2025-03",
          },
          {
            id: "featured",
            listens: 12,
            lastHeardOn: "2025-02-06",
            mostIn: "2025-01",
          },
        ],
      },
    );
  });
});

// count months in a row from the month, "YYYY-MM"
const monthsFrom = (month, count) =>
  Array.from({ length: count }, (_, i) => {
    const [year, first] = month.split("-").map(Number);
    const n = year * 12 + first - 1 + i;
    return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
  });

describe("what was always there", { skip: withoutDatabase }, () => {
  const { getAlwaysThere } = queries ?? {};

  it("is what was played in 12 different months at least, the most months first, then as the tops rank them", async () => {
    await catalog({
      artists: { folk: [] },
      songs: {
        evergreen: ["folk"],
        steady: ["folk"],
        loud: ["folk"],
        seasonal: ["folk"],
      },
    });
    const account = await accountListening([
      ...monthsFrom("2024-01", 14).flatMap((month) =>
        listensIn(month, 1, "evergreen", ["folk"]),
      ),
      ...monthsFrom("2024-03", 12).flatMap((month) =>
        listensIn(month, 2, "steady", ["folk"]),
      ),
      ...monthsFrom("2024-02", 12).flatMap((month) =>
        listensIn(month, 1, "loud", ["folk"]),
      ),
      ...monthsFrom("2024-01", 11).flatMap((month) =>
        listensIn(month, 5, "seasonal", ["folk"]),
      ),
    ]);
    const songs = await getAlwaysThere(account, "songs", NOW, 2);

    assert.equal(songs.count, 3);
    assert.deepEqual(
      songs.items.map(({ id, months, listens, since }) => ({
        id,
        months,
        listens,
        since,
      })),
      [
        { id: "evergreen", months: 14, listens: 14, since: "2024-01" },
        { id: "steady", months: 12, listens: 24, since: "2024-03" },
      ],
    );
  });
});

// Albums of one song each, released on the date by their artist, of the type
// given or albums
async function releases(list) {
  const { AlbumModel, ArtistModel, TrackModel } = queries;
  await upserted(
    ArtistModel,
    [...new Set(list.map(({ artist }) => artist))].map((id) => ({
      id,
      name: id,
      images: [],
    })),
  );
  await upserted(
    AlbumModel,
    list.map(({ album, artist, date, type = "album" }) => ({
      id: album,
      name: album,
      artists: [artist],
      album_type: type,
      release_date: date,
      images: [],
    })),
  );
  await upserted(
    TrackModel,
    list.map(({ album, artist }) => ({
      id: `${album}-song`,
      name: album,
      duration_ms: 3 * MINUTE,
      album,
      artists: [artist],
    })),
  );
}

// The first listen of the release, at noon in Paris on the day
const firstHeard = ({ album, artist }, day) => ({
  song: `${album}-song`,
  album,
  artists: [artist],
  at: `${day}T11:00:00Z`,
});

describe("the artists heard fast", { skip: withoutDatabase }, () => {
  const { getFastestArtists } = queries ?? {};

  it("are ranked by the median days from a release to its first listen, 3 releases at least", async () => {
    const release = (album, artist, date, type) => ({
      album,
      artist,
      date,
      type,
    });
    const prompt = [
      release("p1", "prompt", "2024-02-01"),
      release("p2", "prompt", "2024-03-01"),
      release("p3", "prompt", "2024-04-01"),
    ];
    const slow = [
      release("s1", "slow", "2024-02-01"),
      release("s2", "slow", "2024-03-01"),
      release("s3", "slow", "2024-04-01"),
      release("s4", "slow", "2024-05-01"),
    ];
    const pair = [
      release("d1", "pair", "2024-02-01"),
      release("d2", "pair", "2024-03-01"),
    ];
    const left = {
      compilation: release("hits", "prompt", "2024-05-01", "compilation"),
      beforeHistory: release("oldie", "slow", "2023-06-01"),
      yearOnly: release("vague", "slow", "2024"),
      swapped: release("swapped", "slow", "2024-08-01"),
    };
    await releases([...prompt, ...slow, ...pair, ...Object.values(left)]);
    const account = await accountListening([
      firstHeard(release("start", "pair", "2020-01-01"), "2024-01-01"),
      firstHeard(prompt[0], "2024-02-01"),
      firstHeard(prompt[0], "2024-02-02"),
      firstHeard(prompt[1], "2024-03-03"),
      firstHeard(prompt[2], "2024-04-11"),
      firstHeard(slow[0], "2024-03-02"),
      firstHeard(slow[1], "2024-04-10"),
      firstHeard(slow[2], "2024-05-21"),
      firstHeard(slow[3], "2024-06-30"),
      firstHeard(pair[0], "2024-02-01"),
      firstHeard(pair[1], "2024-03-01"),
      firstHeard(left.compilation, "2024-05-01"),
      firstHeard(left.beforeHistory, "2024-01-05"),
      firstHeard(left.yearOnly, "2024-01-06"),
      firstHeard(left.swapped, "2024-07-20"),
    ]);
    const artists = await getFastestArtists(account, NOW);

    assert.deepEqual(
      artists.items.map(({ id, releases: count, medianDays, dayOne }) => ({
        id,
        releases: count,
        medianDays,
        dayOne,
      })),
      [
        { id: "prompt", releases: 3, medianDays: 2, dayOne: 1 },
        { id: "slow", releases: 4, medianDays: 45, dayOne: 0 },
      ],
    );
    assert.equal(artists.count, 2);
    assert.equal(artists.items[0].artist.name, "prompt");
  });
});

// A hook of the song: 4 listens a week for the 3 weeks from a Monday
const hookFrom = (song, monday) =>
  [0, 7, 14].flatMap((days) =>
    [0, 1, 2, 3].map((minutes) => ({
      song,
      artists: ["hooker"],
      at: new Date(
        Date.parse(`${monday}T11:00:00Z`) +
          days * 86_400_000 +
          minutes * 5 * MINUTE,
      ),
    })),
  );

describe("the hooks of each year", { skip: withoutDatabase }, () => {
  const { getHooksPerYear } = queries ?? {};

  it("are the 3 strongest first hooks of each year, the latest year first", async () => {
    const songs = ["y1", "y2", "y3", "y4", "z"];
    await catalog({
      artists: { hooker: [] },
      songs: Object.fromEntries(songs.map((song) => [song, ["hooker"]])),
    });
    const account = await accountListening([
      ...hookFrom("y1", "2024-03-04"),
      { song: "y1", artists: ["hooker"], at: "2024-03-05T11:00:00Z" },
      ...["y2", "y3", "y4"].flatMap((song) => hookFrom(song, "2024-03-04")),
      // A comeback, which is not a first hook
      ...hookFrom("y1", "2025-03-03"),
      ...hookFrom("z", "2025-06-02"),
    ]);
    const years = await getHooksPerYear(account, NOW);

    assert.deepEqual(
      years.map(({ year, hooks }) => ({
        year,
        hooks: hooks.map(({ id, plays }) => [id, plays]),
      })),
      [
        { year: 2025, hooks: [["z", 12]] },
        {
          year: 2024,
          hooks: [
            ["y1", 13],
            ["y2", 12],
            ["y3", 12],
          ],
        },
      ],
    );
    assert.equal(years[0].hooks[0].track.name, "z");
    assert.deepEqual(years[1].hooks[0].curve, [0, 0, 0, 0, 5, 4, 4]);
  });
});
