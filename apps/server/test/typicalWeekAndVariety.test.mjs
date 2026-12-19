import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

// Paris is an hour ahead of UTC in winter
const parisDay = (day) => new Date(`${day}T00:00:00+01:00`);
const MINUTE = 60_000;
const DAY = 86_400_000;
const NOW = new Date("2026-04-15T12:00:00Z");
const LOCAL = "local-unidentified";

// The listens of an owner: the song, the instant, the time played, 3 minutes
// unless told otherwise, and its credited artists, the main one first. A
// listen can be removed or by a blacklisted artist.
const listened = (owner, plays) =>
  queries.InfosModel.insertMany(
    plays.map(
      ({
        song = "song",
        at,
        ms = 3 * MINUTE,
        artists = [`${song}-artist`],
        left,
      }) => ({
        owner,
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

// An account in Paris that played these listens
async function accountListening(plays, { blacklistedArtists = [] } = {}) {
  const account = {
    _id: new queries.Types.ObjectId(),
    settings: {
      metricUsed: "number",
      timezone: "Europe/Paris",
      blacklistedArtists,
    },
  };
  await listened(account._id, plays);
  return account;
}

// The day so many days after a "YYYY-MM-DD" day
const after = (day, days) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY)
    .toISOString()
    .slice(0, 10);

// A listen at each of these hours in Paris, in winter, on these days of each
// week from a Monday, 0 for the Monday to 6 for the Sunday
const winterWeeks = (monday, weeks, days, hours) =>
  Array.from({ length: weeks }, (_, week) => week).flatMap((week) =>
    days.flatMap((day) =>
      hours.map((hour) => ({
        at: `${after(monday, 7 * week + day)}T${String(hour).padStart(2, "0")}:00:00+01:00`,
      })),
    ),
  );

const WEEKDAYS = [0, 1, 2, 3, 4];
const WEEKEND = [5, 6];
const EVENINGS = [17, 18, 19, 20, 21];
const MORNINGS = [5, 6, 7, 8, 9, 10];

describe("the typical week of a period", { skip: withoutDatabase }, () => {
  const { getTypicalWeek } = queries ?? {};
  const march = [parisDay("2026-03-01"), parisDay("2026-03-15")];

  it("holds the listens of each hour of each weekday in the time zone of the statistics, but the removed ones and those of a blacklisted artist", async () => {
    const account = await accountListening([
      // 20:30 and 20:45 on Monday 2 March in Paris
      { at: "2026-03-02T19:30:00Z" },
      { at: "2026-03-02T19:45:00Z", ms: MINUTE },
      // 00:30 on Sunday 8 March in Paris
      { at: "2026-03-07T23:30:00Z" },
      { at: "2026-03-03T10:00:00Z", left: "listen" },
      { at: "2026-03-04T10:00:00Z", left: "artist" },
    ]);
    const { hours } = await getTypicalWeek(account, ...march, NOW);

    assert.deepEqual(hours, [
      { weekday: 1, hour: 20, listens: 2, durationMs: 4 * MINUTE },
      { weekday: 7, hour: 0, listens: 1, durationMs: 3 * MINUTE },
    ]);
  });

  it("are compared with the usual week of the whole history up to now", async () => {
    const account = await accountListening([
      // 8 weeks of weekday evenings and weekend mornings
      ...winterWeeks("2025-12-01", 8, WEEKDAYS, EVENINGS),
      ...winterWeeks("2025-12-01", 8, WEEKEND, MORNINGS),
      // Then 4 weeks of weekday evenings, the weekend mornings at 10 only
      ...winterWeeks("2026-02-02", 4, WEEKDAYS, EVENINGS),
      ...winterWeeks("2026-02-02", 4, WEEKEND, [10]),
    ]);
    const { usual } = await getTypicalWeek(
      account,
      parisDay("2026-02-02"),
      parisDay("2026-03-02"),
      NOW,
    );

    assert.equal(usual.hours.length, 7 * 24);
    // 93% of the period on weekday evenings, against 74% of the history
    assert.deepEqual(usual.more, {
      weekend: false,
      part: "evening",
      points: 18,
    });
    assert.deepEqual(usual.fewer, {
      weekend: true,
      part: "morning",
      points: -18,
    });
  });

  it("tell a gap from chance by how close together the listens come", async () => {
    // A Saturday morning a week before the period, and 2 in it
    const saturdays = Array.from({ length: 12 }, (_, i) => ({
      at: `${after("2025-11-01", 7 * i)}T10:00:00+01:00`,
    }));
    const mondayEvening = async (mondays) => {
      const account = await accountListening([...saturdays, ...mondays]);
      const { usual } = await getTypicalWeek(
        account,
        parisDay("2026-01-05"),
        parisDay("2026-02-16"),
        NOW,
      );
      return usual.hours.find(
        ({ weekday, hour }) => weekday === 1 && hour === 20,
      );
    };

    // 6 listens on Monday evenings, against 2.7 expected
    const spread = await mondayEvening(
      Array.from({ length: 6 }, (_, i) => ({
        at: `${after("2026-01-05", 7 * i)}T20:00:00+01:00`,
      })),
    );
    assert.equal(spread.listens, 6);
    assert.equal(spread.ratio.toFixed(2), "2.25");
    // All of them in a single hour, as chance could make them
    const together = await mondayEvening(
      Array.from({ length: 6 }, (_, i) => ({
        at: `2026-01-05T20:${String(5 * i).padStart(2, "0")}:00+01:00`,
      })),
    );
    assert.equal(together.listens, 6);
    assert.equal(together.ratio, null);
  });

  it("are not compared when the period holds every listen up to now, or none", async () => {
    const account = await accountListening([
      { at: "2026-03-02T19:30:00Z" },
      { at: "2026-03-03T19:30:00Z" },
    ]);

    assert.equal((await getTypicalWeek(account, ...march, NOW)).usual, null);
    assert.deepEqual(
      await getTypicalWeek(
        account,
        parisDay("2026-01-01"),
        parisDay("2026-02-01"),
        NOW,
      ),
      { hours: [], usual: null },
    );
  });
});

describe("the variety of a period", { skip: withoutDatabase }, () => {
  const { getVariety } = queries ?? {};
  const march = [parisDay("2026-03-01"), parisDay("2026-03-15")];

  it("counts in each step its listens and the different songs and artists they went to, in the time zone of the statistics", async () => {
    const account = await accountListening([
      {
        song: "duet",
        at: "2026-03-02T11:00:00Z",
        artists: ["singer", "guest"],
      },
      {
        song: "duet",
        at: "2026-03-02T12:00:00Z",
        artists: ["singer", "guest"],
      },
      { song: "solo", at: "2026-03-02T13:00:00Z", artists: ["singer"] },
      // 00:30 on 3 March in Paris
      { song: "solo", at: "2026-03-02T23:30:00Z", artists: ["singer"] },
    ]);

    assert.deepEqual(await getVariety(account, ...march, "day"), [
      {
        _id: { year: 2026, month: 3, day: 2 },
        listens: 3,
        songs: 2,
        artists: 2,
      },
      {
        _id: { year: 2026, month: 3, day: 3 },
        listens: 1,
        songs: 1,
        artists: 1,
      },
    ]);
  });

  it("leaves out the removed listens and those of a blacklisted artist, and counts no unidentified local file as a song or an artist", async () => {
    const account = await accountListening(
      [
        {
          song: "kept",
          at: "2026-03-02T11:00:00Z",
          artists: ["singer", "shunned"],
        },
        { song: "removed", at: "2026-03-02T12:00:00Z", left: "listen" },
        {
          song: "shunned-song",
          at: "2026-03-02T13:00:00Z",
          artists: ["shunned"],
          left: "artist",
        },
        { song: LOCAL, at: "2026-03-02T14:00:00Z", artists: [LOCAL] },
      ],
      { blacklistedArtists: ["shunned"] },
    );

    assert.deepEqual(await getVariety(account, ...march, "month"), [
      { _id: { year: 2026, month: 3 }, listens: 2, songs: 1, artists: 1 },
    ]);
  });
});

describe(
  "the routes of the typical week and the variety",
  { skip: withoutDatabase },
  () => {
    const { Types, UserModel, createPrivateData, getPrivateData } =
      queries ?? {};
    const march = [parisDay("2026-03-01"), parisDay("2026-03-15")];

    before(() => createPrivateData());

    it("answer the typical week and the variety of the period", async () => {
      const { jwtPrivateKey } = await getPrivateData();
      const user = await UserModel.create({
        username: "weekly",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default", timezone: "Europe/Paris" },
      });
      await listened(user._id, [
        { at: "2026-02-02T19:30:00Z" },
        { at: "2026-03-02T19:30:00Z" },
        { song: "other", at: "2026-03-02T19:45:00Z" },
      ]);
      const token = jwt.sign({ userId: user._id.toString() }, jwtPrivateKey);
      const [from, to] = march.map((date) => date.toISOString());
      const answer = async (path) => {
        const response = await fetch(`${url}/spotify/habits/${path}`, {
          headers: { cookie: `token=${token}` },
          signal: AbortSignal.timeout(3000),
        });
        assert.equal(response.status, 200);
        return response.json();
      };

      const week = await answer(`week?start=${from}&end=${to}`);
      assert.deepEqual(week.hours, [
        { weekday: 1, hour: 20, listens: 2, durationMs: 6 * MINUTE },
      ]);
      assert.equal(week.usual.hours.length, 7 * 24);
      assert.deepEqual(
        await answer(`variety?start=${from}&end=${to}&timeSplit=month`),
        [{ _id: { year: 2026, month: 3 }, listens: 2, songs: 2, artists: 2 }],
      );
    });
  },
);
