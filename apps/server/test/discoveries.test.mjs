import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// Paris is an hour ahead of UTC in winter
const parisDay = (day) => new Date(`${day}T00:00:00+01:00`);
const MINUTE = 60_000;
const march = [parisDay("2026-03-01"), parisDay("2026-04-01")];

// The songs, their albums and their artists, each named after its song, and
// the artists credited beside them
async function catalog(songs, artists = []) {
  const { AlbumModel, ArtistModel, TrackModel } = queries;
  await ArtistModel.insertMany(
    [...songs.map((song) => `${song}-artist`), ...artists].map((id) => ({
      id,
      name: id,
      images: [],
    })),
  );
  await AlbumModel.insertMany(
    songs.map((song) => ({
      id: `${song}-album`,
      name: song,
      artists: [`${song}-artist`],
      images: [],
    })),
  );
  await TrackModel.insertMany(
    songs.map((song) => ({
      id: song,
      name: song,
      duration_ms: 3 * MINUTE,
      album: `${song}-album`,
      artists: [`${song}-artist`],
    })),
  );
}

// An account in Paris that played these listens: the song, the instant, the
// time played, 3 minutes unless told otherwise, and its credited artists, the
// song's own unless told otherwise. A listen can be removed or by a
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
    plays.map(
      ({ song, at, ms = 3 * MINUTE, artists = [`${song}-artist`], left }) => ({
        owner: account._id,
        id: song,
        albumId: `${song}-album`,
        primaryArtistId: artists[0],
        artistIds: artists,
        durationMs: ms,
        played_at: new Date(at),
        ...(left && { blacklistedBy: [left] }),
      }),
    ),
  );
  return account;
}

// A listen of the song at noon in Paris on each of these days
const atNoon = (song, ...days) =>
  days.map((day) => ({ song, at: `${day}T11:00:00Z` }));

const shown = ({ items }) =>
  items.map(({ id, listens, firstListenedOn }) => ({
    id,
    listens,
    firstListenedOn,
  }));

describe("the new songs of a period", { skip: withoutDatabase }, () => {
  const { getNewSongs } = queries ?? {};

  it("are the songs first heard in it, ranked as the tops rank them", async () => {
    await catalog(["known", "fresh", "loved"]);
    const account = await accountListening([
      ...atNoon("known", "2026-02-10", "2026-03-05"),
      ...atNoon("fresh", "2026-03-02"),
      ...atNoon("loved", "2026-03-03", "2026-03-04", "2026-03-09"),
    ]);
    const songs = await getNewSongs(account, ...march);

    assert.equal(songs.count, 2);
    assert.deepEqual(shown(songs), [
      { id: "loved", listens: 3, firstListenedOn: "2026-03-03" },
      { id: "fresh", listens: 1, firstListenedOn: "2026-03-02" },
    ]);
    assert.equal(songs.items[0].track.name, "loved");
  });

  it("rank by time when the account measures by time", async () => {
    await catalog(["long", "short"]);
    const account = await accountListening(
      [
        { song: "long", at: "2026-03-02T11:00:00Z", ms: 10 * MINUTE },
        ...atNoon("short", "2026-03-03", "2026-03-04", "2026-03-05"),
      ],
      { metricUsed: "duration" },
    );
    const songs = await getNewSongs(account, ...march);

    assert.deepEqual(
      songs.items.map(({ id }) => id),
      ["long", "short"],
    );
  });

  it("tell those by an artist credited before the period", async () => {
    await catalog(["duet", "deep-cut", "debut", "debut-again"], ["old-artist"]);
    const account = await accountListening([
      // The artist, credited beside another
      {
        song: "duet",
        at: "2026-02-10T11:00:00Z",
        artists: ["duet-artist", "old-artist"],
      },
      { song: "deep-cut", at: "2026-03-02T11:00:00Z", artists: ["old-artist"] },
      ...atNoon("debut", "2026-03-03"),
      // By an artist new in the period too
      {
        song: "debut-again",
        at: "2026-03-10T11:00:00Z",
        artists: ["debut-artist"],
      },
    ]);
    const songs = await getNewSongs(account, ...march);

    assert.equal(songs.byKnownArtists, 1);
    assert.deepEqual(
      songs.items.map(({ id, byKnownArtist }) => ({ id, byKnownArtist })),
      [
        { id: "debut", byKnownArtist: false },
        { id: "debut-again", byKnownArtist: false },
        { id: "deep-cut", byKnownArtist: true },
      ],
    );
  });

  it("keep their count and their share of the period when listing a few", async () => {
    await catalog(["before", "single", "favourite"]);
    const account = await accountListening([
      ...atNoon("before", "2026-02-10", "2026-03-05"),
      { song: "single", at: "2026-03-02T11:00:00Z", ms: 10 * MINUTE },
      ...atNoon("favourite", "2026-03-03", "2026-03-04", "2026-03-09"),
    ]);
    const songs = await getNewSongs(account, ...march, 1);

    assert.equal(songs.count, 2);
    assert.deepEqual(
      songs.items.map(({ id }) => id),
      ["favourite"],
    );
    assert.deepEqual(songs.listened, { listens: 4, durationMs: 19 * MINUTE });
    assert.deepEqual(songs.periodListened, {
      listens: 5,
      durationMs: 22 * MINUTE,
    });
  });

  it("leave out the removed listens and those of a blacklisted artist", async () => {
    await catalog(["regained", "banned"]);
    const account = await accountListening(
      [
        { song: "regained", at: "2026-02-10T11:00:00Z", left: "listen" },
        ...atNoon("regained", "2026-03-02"),
        { song: "banned", at: "2026-03-03T11:00:00Z", left: "artist" },
      ],
      { blacklistedArtists: ["banned-artist"] },
    );
    const songs = await getNewSongs(account, ...march);

    assert.deepEqual(shown(songs), [
      { id: "regained", listens: 1, firstListenedOn: "2026-03-02" },
    ]);
  });
});

describe("the new artists of a period", { skip: withoutDatabase }, () => {
  const { getNewArtists } = queries ?? {};

  it("are the artists first credited in it, main or featured, ranked as the tops rank them", async () => {
    await catalog(["older", "together", "alone"], ["guest"]);
    const account = await accountListening([
      ...atNoon("older", "2026-02-10", "2026-03-05"),
      ...["2026-03-02", "2026-03-03"].map((day) => ({
        song: "together",
        at: `${day}T11:00:00Z`,
        artists: ["together-artist", "guest"],
      })),
      ...["2026-03-04", "2026-03-05"].map((day) => ({
        song: "alone",
        at: `${day}T11:00:00Z`,
        artists: ["together-artist"],
      })),
    ]);
    const artists = await getNewArtists(account, ...march);

    assert.equal(artists.count, 2);
    assert.deepEqual(shown(artists), [
      { id: "together-artist", listens: 4, firstListenedOn: "2026-03-02" },
      { id: "guest", listens: 2, firstListenedOn: "2026-03-02" },
    ]);
    assert.equal(artists.items[1].artist.name, "guest");

    const first = await getNewArtists(account, ...march, 1);
    assert.equal(first.count, 2);
    assert.deepEqual(
      first.items.map(({ id }) => id),
      ["together-artist"],
    );
  });

  it("leave out a blacklisted artist, even featured", async () => {
    await catalog(["pair"], ["shunned"]);
    const account = await accountListening(
      [
        {
          song: "pair",
          at: "2026-03-02T11:00:00Z",
          artists: ["pair-artist", "shunned"],
        },
      ],
      { blacklistedArtists: ["shunned"] },
    );
    const artists = await getNewArtists(account, ...march);

    assert.deepEqual(
      artists.items.map(({ id }) => id),
      ["pair-artist"],
    );
  });
});

// A listen of the song at noon on each of the n days up to the last
const daysUpTo = (song, last, n) =>
  Array.from({ length: n }, (_, i) => ({
    song,
    at: new Date(
      Date.parse(`${last}T11:00:00Z`) - i * 86_400_000,
    ).toISOString(),
  }));

describe("the returns of a period", { skip: withoutDatabase }, () => {
  const { getReturns } = queries ?? {};

  it("are the artists played again after 182 days without a listen, having had 10 before", async () => {
    await catalog(["faithful", "almost", "fleeting"]);
    const account = await accountListening([
      // 182 days from 1 September to 2 March
      ...daysUpTo("faithful", "2025-09-01", 10),
      ...atNoon("faithful", "2026-03-02", "2026-03-05"),
      // 181 days
      ...daysUpTo("almost", "2025-09-01", 10),
      ...atNoon("almost", "2026-03-01"),
      // 9 listens before
      ...daysUpTo("fleeting", "2025-08-01", 9),
      ...atNoon("fleeting", "2026-03-03"),
    ]);
    const found = await getReturns(account, ...march);

    assert.equal(found.count, 1);
    assert.deepEqual(
      found.items.map(({ id, returns, backOn, lastHeardOn, listens }) => ({
        id,
        returns,
        backOn,
        lastHeardOn,
        listens,
      })),
      [
        {
          id: "faithful-artist",
          returns: 1,
          backOn: "2026-03-02",
          lastHeardOn: "2025-09-01",
          listens: 2,
        },
      ],
    );
    assert.equal(found.items[0].artist.name, "faithful-artist");
  });

  it("count the 182 days in days of the time zone of the statistics, whatever the hours", async () => {
    await catalog(["late"]);
    const account = await accountListening([
      ...daysUpTo("late", "2025-08-31", 9),
      // 22:00 on 1 September in Paris, then 08:00 on 2 March
      { song: "late", at: "2025-09-01T20:00:00Z" },
      { song: "late", at: "2026-03-02T07:00:00Z" },
    ]);
    const found = await getReturns(account, ...march);

    assert.deepEqual(
      found.items.map(({ id, backOn }) => ({ id, backOn })),
      [{ id: "late-artist", backOn: "2026-03-02" }],
    );
  });

  it("rank them by the listening since they returned, the limit first", async () => {
    await catalog(["alpha", "zulu"]);
    const account = await accountListening([
      ...daysUpTo("alpha", "2025-08-01", 10),
      ...atNoon("alpha", "2026-03-02"),
      ...daysUpTo("zulu", "2025-08-01", 10),
      ...atNoon("zulu", "2026-03-03", "2026-03-04", "2026-03-05"),
    ]);
    const all = await getReturns(account, ...march);
    const first = await getReturns(account, ...march, 1);

    assert.deepEqual(
      all.items.map(({ id, listens }) => ({ id, listens })),
      [
        { id: "zulu-artist", listens: 3 },
        { id: "alpha-artist", listens: 1 },
      ],
    );
    assert.deepEqual(
      { count: first.count, ids: first.items.map(({ id }) => id) },
      { count: 2, ids: ["zulu-artist"] },
    );
  });

  it("count each return in the period it falls in, a break inside the period too", async () => {
    await catalog(["twice-back"]);
    const account = await accountListening([
      ...daysUpTo("twice-back", "2025-01-10", 10),
      ...atNoon("twice-back", "2025-09-01"),
      ...atNoon("twice-back", "2026-03-10"),
    ]);
    const longer = await getReturns(account, parisDay("2025-01-01"), march[1]);
    const inMarch = await getReturns(account, ...march);

    assert.deepEqual(
      [longer, inMarch].map(({ count, returns, items }) => ({
        count,
        returns,
        backOn: items[0].backOn,
      })),
      [
        { count: 1, returns: 2, backOn: "2025-09-01" },
        { count: 1, returns: 1, backOn: "2026-03-10" },
      ],
    );
  });
});

// A hook of the song: 4 listens a week for the 3 weeks from a Monday
const hookFrom = (song, monday) =>
  [0, 7, 14].flatMap((days) =>
    [0, 1, 2, 3].map((minutes) => ({
      song,
      at: new Date(
        Date.parse(`${monday}T11:00:00Z`) +
          days * 86_400_000 +
          minutes * 5 * MINUTE,
      ).toISOString(),
    })),
  );

describe("the hooked songs of a period", { skip: withoutDatabase }, () => {
  const { getHookedSongs } = queries ?? {};
  const half = [parisDay("2026-01-01"), parisDay("2026-07-01")];
  const now = new Date("2026-09-01T12:00:00Z");
  const many = ["h1", "h2", "h3", "h4", "h5", "h6"];

  it("are all the songs hooked in it, each once by its strongest hook", async () => {
    await catalog([...many, "twice"]);
    const account = await accountListening([
      ...many.flatMap((song) => hookFrom(song, "2026-03-02")),
      ...hookFrom("twice", "2026-01-05"),
      // Back 14 weeks after, played more
      ...hookFrom("twice", "2026-05-04"),
      { song: "twice", at: "2026-05-06T11:00:00Z" },
    ]);
    const hooked = await getHookedSongs(account, ...half, now);

    assert.equal(hooked.count, 7);
    assert.deepEqual(
      hooked.items.map(({ id, kind, plays }) => ({ id, kind, plays })),
      [
        { id: "twice", kind: "comeback", plays: 13 },
        ...many.map((id) => ({ id, kind: "first", plays: 12 })),
      ],
    );
    assert.equal(hooked.items[0].track.name, "twice");
    // Its 4 quiet weeks before it, then its weeks
    assert.deepEqual(hooked.items[0].curve, [0, 0, 0, 0, 5, 4, 4]);

    const few = await getHookedSongs(account, ...half, now, 3);
    assert.equal(few.count, 7);
    assert.deepEqual(
      few.items.map(({ id }) => id),
      ["twice", "h1", "h2"],
    );
  });
});
