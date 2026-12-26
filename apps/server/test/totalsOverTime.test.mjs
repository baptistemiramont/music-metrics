import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

const MINUTE = 60_000;
const start = new Date("2025-01-01T00:00:00Z");
const end = new Date("2027-01-01T00:00:00Z");

// The listens of an account in Paris, an hour ahead of UTC in winter: the
// second one is played at 00:30 on 1 January there, still 2025 in UTC.
const plays = [
  { at: "2025-12-31T12:00:00Z", song: "duet", minutes: 3 },
  { at: "2025-12-31T23:30:00Z", song: "solo", minutes: 2 },
  { at: "2026-01-01T12:00:00Z", song: "duet", minutes: 3 },
  { at: "2026-01-01T12:30:00Z", song: "duet", minutes: 3 },
  { at: "2026-02-03T12:00:00Z", song: "solo", minutes: 2 },
];

const artistsOf = { duet: ["singer", "rapper"], solo: ["singer"] };

// What each step of the period adds up to, by the time split that cuts it.
const steps = {
  all: [{ _id: null, listens: 5, songs: 2, minutes: 13, artists: 2 }],
  year: [
    { _id: { year: 2025 }, listens: 1, songs: 1, minutes: 3, artists: 2 },
    { _id: { year: 2026 }, listens: 4, songs: 2, minutes: 10, artists: 2 },
  ],
  month: [
    {
      _id: { year: 2025, month: 12 },
      listens: 1,
      songs: 1,
      minutes: 3,
      artists: 2,
    },
    {
      _id: { year: 2026, month: 1 },
      listens: 3,
      songs: 2,
      minutes: 8,
      artists: 2,
    },
    {
      _id: { year: 2026, month: 2 },
      listens: 1,
      songs: 1,
      minutes: 2,
      artists: 1,
    },
  ],
  week: [
    {
      _id: { year: 2025, week: 52 },
      listens: 1,
      songs: 1,
      minutes: 3,
      artists: 2,
    },
    {
      _id: { year: 2026, week: 0 },
      listens: 3,
      songs: 2,
      minutes: 8,
      artists: 2,
    },
    {
      _id: { year: 2026, week: 5 },
      listens: 1,
      songs: 1,
      minutes: 2,
      artists: 1,
    },
  ],
  day: [
    {
      _id: { year: 2025, month: 12, day: 31 },
      listens: 1,
      songs: 1,
      minutes: 3,
      artists: 2,
    },
    {
      _id: { year: 2026, month: 1, day: 1 },
      listens: 3,
      songs: 2,
      minutes: 8,
      artists: 2,
    },
    {
      _id: { year: 2026, month: 2, day: 3 },
      listens: 1,
      songs: 1,
      minutes: 2,
      artists: 1,
    },
  ],
  hour: [
    {
      _id: { year: 2025, month: 12, day: 31, hour: 13 },
      listens: 1,
      songs: 1,
      minutes: 3,
      artists: 2,
    },
    {
      _id: { year: 2026, month: 1, day: 1, hour: 0 },
      listens: 1,
      songs: 1,
      minutes: 2,
      artists: 1,
    },
    {
      _id: { year: 2026, month: 1, day: 1, hour: 13 },
      listens: 2,
      songs: 1,
      minutes: 6,
      artists: 2,
    },
    {
      _id: { year: 2026, month: 2, day: 3, hour: 13 },
      listens: 1,
      songs: 1,
      minutes: 2,
      artists: 1,
    },
  ],
};

describe("the totals of a period", { skip: withoutDatabase }, () => {
  const { InfosModel, Types } = queries ?? {};
  const { differentArtistsPer, getDayRepartition, getSongsPer, getTimePer } =
    queries ?? {};

  const accountWith = (settings = {}) => ({
    _id: owner,
    settings: {
      metricUsed: "number",
      timezone: "Europe/Paris",
      blacklistedArtists: [],
      ...settings,
    },
  });
  const owner = queries && new Types.ObjectId();

  before(() =>
    InfosModel.insertMany(
      plays.map(({ at, song, minutes }) => ({
        owner,
        id: song,
        albumId: `${song}-album`,
        primaryArtistId: artistsOf[song][0],
        artistIds: artistsOf[song],
        durationMs: minutes * MINUTE,
        played_at: new Date(at),
      })),
    ),
  );

  for (const [timeSplit, expected] of Object.entries(steps)) {
    it(`counts the listens and the different songs by ${timeSplit}`, async () => {
      assert.deepEqual(
        await getSongsPer(accountWith(), start, end, timeSplit),
        expected.map(({ _id, listens, songs }) => ({
          _id,
          count: listens,
          differents: songs,
        })),
      );
    });

    it(`adds up the time listened by ${timeSplit}`, async () => {
      assert.deepEqual(
        await getTimePer(accountWith(), start, end, timeSplit),
        expected.map(({ _id, minutes }) => ({ _id, count: minutes * MINUTE })),
      );
    });

    it(`counts the different credited artists by ${timeSplit}`, async () => {
      assert.deepEqual(
        await differentArtistsPer(accountWith(), start, end, timeSplit),
        expected.map(({ _id, artists }) => ({ _id, differents: artists })),
      );
    });
  }

  it("leaves a blacklisted artist out of the different artists, even featured", async () => {
    const account = accountWith({ blacklistedArtists: ["rapper"] });

    assert.deepEqual(await differentArtistsPer(account, start, end, "all"), [
      { _id: null, differents: 1 },
    ]);
  });

  it("answers no step for a period without a listen", async () => {
    const before2025 = new Date("2024-01-01T00:00:00Z");

    for (const totalsPer of [getSongsPer, getTimePer, differentArtistsPer]) {
      assert.deepEqual(
        await totalsPer(accountWith(), before2025, start, "all"),
        [],
      );
    }
  });

  it("counts the listens of each hour of the day in the time zone of the account", async () => {
    assert.deepEqual(await getDayRepartition(accountWith(), start, end), [
      { _id: 0, count: 1 },
      { _id: 13, count: 4 },
    ]);
  });

  it("adds up the time of each hour of the day for an account that measures by duration", async () => {
    const account = accountWith({ metricUsed: "duration" });

    assert.deepEqual(await getDayRepartition(account, start, end), [
      { _id: 0, count: 2 * MINUTE },
      { _id: 13, count: 11 * MINUTE },
    ]);
  });
});
