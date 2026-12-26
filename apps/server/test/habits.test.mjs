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

// An account in Paris that played these listens: the song, the instant and
// the time played, 3 minutes unless told otherwise. A listen can be removed
// or by a blacklisted artist.
function accountListening(plays, { metricUsed = "number" } = {}) {
  const { InfosModel, Types } = queries;
  const account = {
    _id: new Types.ObjectId(),
    firstListenedAt: new Date(
      Math.min(...plays.map(({ at }) => Date.parse(at))),
    ),
    settings: { metricUsed, timezone: "Europe/Paris", blacklistedArtists: [] },
  };
  return InfosModel.insertMany(
    plays.map(({ song = "song", at, ms = 3 * MINUTE, left }) => ({
      owner: account._id,
      id: song,
      albumId: `${song}-album`,
      primaryArtistId: `${song}-artist`,
      artistIds: [`${song}-artist`],
      durationMs: ms,
      played_at: new Date(at),
      ...(left && { blacklistedBy: [left] }),
    })),
  ).then(() => account);
}

// A listen at noon in Paris on each of these days
const atNoon = (...days) => days.map((day) => ({ at: `${day}T11:00:00Z` }));

describe("the listening days of a period", { skip: withoutDatabase }, () => {
  const { getListeningDays } = queries ?? {};
  const march = [parisDay("2026-03-01"), parisDay("2026-04-01")];

  it("are the days with a listen, in the time zone of the statistics", async () => {
    // 23:30 in UTC on 5 March is 00:30 on 6 March in Paris
    const account = await accountListening([
      { at: "2026-03-05T11:00:00Z" },
      { at: "2026-03-05T23:30:00Z", ms: MINUTE },
    ]);
    const { days } = await getListeningDays(account, ...march, march[1]);

    assert.deepEqual(days, [
      { day: "2026-03-05", listens: 1, durationMs: 3 * MINUTE },
      { day: "2026-03-06", listens: 1, durationMs: MINUTE },
    ]);
  });

  it("leave out the removed listens and those of a blacklisted artist", async () => {
    const account = await accountListening([
      ...atNoon("2026-03-05"),
      { at: "2026-03-06T11:00:00Z", left: "listen" },
      { at: "2026-03-07T11:00:00Z", left: "artist" },
    ]);
    const { days } = await getListeningDays(account, ...march, march[1]);

    assert.deepEqual(
      days.map(({ day }) => day),
      ["2026-03-05"],
    );
  });

  it("count their longest streak in the period only", async () => {
    const account = await accountListening(
      atNoon(
        "2026-02-26",
        "2026-02-27",
        "2026-02-28",
        "2026-03-01",
        "2026-03-02",
        "2026-03-10",
      ),
    );
    const { longestStreak } = await getListeningDays(
      account,
      ...march,
      march[1],
    );

    assert.deepEqual(longestStreak, {
      days: 2,
      start: "2026-03-01",
      end: "2026-03-02",
    });
  });

  it("count the current streak over the whole history, up to today", async () => {
    const account = await accountListening(
      atNoon("2026-02-27", "2026-02-28", "2026-03-01", "2026-03-02"),
    );
    const today = new Date("2026-03-02T18:00:00Z");
    const { currentStreak } = await getListeningDays(
      account,
      march[0],
      today,
      today,
    );

    assert.equal(currentStreak, 4);
  });

  it("still count the current streak while today has no listen yet, not once a whole day had none", async () => {
    const account = await accountListening(
      atNoon("2026-02-28", "2026-03-01", "2026-03-02"),
    );
    const streakOn = async (now) =>
      (await getListeningDays(account, march[0], new Date(now), new Date(now)))
        .currentStreak;

    assert.equal(await streakOn("2026-03-03T18:00:00Z"), 3);
    assert.equal(await streakOn("2026-03-04T18:00:00Z"), 0);
  });

  it("find their busiest day by listens or by time, as the account measures them", async () => {
    const plays = [
      { at: "2026-03-01T10:00:00Z", ms: MINUTE },
      { at: "2026-03-01T11:00:00Z", ms: MINUTE },
      { at: "2026-03-02T11:00:00Z", ms: 10 * MINUTE },
    ];
    const busiestDay = async (metricUsed) =>
      (
        await getListeningDays(
          await accountListening(plays, { metricUsed }),
          ...march,
          march[1],
        )
      ).busiestDay;

    assert.deepEqual(await busiestDay("number"), {
      day: "2026-03-01",
      listens: 2,
      durationMs: 2 * MINUTE,
    });
    assert.deepEqual(await busiestDay("duration"), {
      day: "2026-03-02",
      listens: 1,
      durationMs: 10 * MINUTE,
    });
  });

  it("run from the first listen of the account to today, in the time zone of the statistics", async () => {
    const account = await accountListening(atNoon("2026-03-05", "2026-03-07"));
    // 23:30 in UTC on 9 March is 00:30 on 10 March in Paris
    const now = new Date("2026-03-09T23:30:00Z");
    const { from, to, today, timezone, periodDays } = await getListeningDays(
      account,
      parisDay("2026-01-01"),
      now,
      now,
    );

    assert.deepEqual(
      { from, to, today, timezone, periodDays },
      {
        from: "2026-03-05",
        to: "2026-03-10",
        today: "2026-03-10",
        timezone: "Europe/Paris",
        periodDays: 6,
      },
    );
  });

  it("run to the last day of a period over before today", async () => {
    const account = await accountListening(atNoon("2026-01-05"));
    const { from, to, today, periodDays } = await getListeningDays(
      account,
      parisDay("2026-01-01"),
      parisDay("2026-02-01"),
      new Date("2026-03-09T12:00:00Z"),
    );

    assert.deepEqual(
      { from, to, today, periodDays },
      {
        from: "2026-01-05",
        to: "2026-01-31",
        today: "2026-03-09",
        periodDays: 27,
      },
    );
  });
});

// The songs, their albums and their artists, each named after its song
async function catalog(...songs) {
  const { AlbumModel, ArtistModel, TrackModel } = queries;
  await ArtistModel.insertMany(
    songs.map((song) => ({ id: `${song}-artist`, name: song, images: [] })),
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

describe("the current streak", { skip: withoutDatabase }, () => {
  const { getCurrentStreak } = queries ?? {};

  it("counts today once it has a listen", async () => {
    const account = await accountListening(
      atNoon("2026-02-26", "2026-02-28", "2026-03-01", "2026-03-02"),
    );

    assert.deepEqual(
      await getCurrentStreak(account, new Date("2026-03-02T18:00:00Z")),
      { days: 3, listenedToday: true },
    );
  });

  it("holds from yesterday while today has no listen yet", async () => {
    const account = await accountListening(atNoon("2026-03-01", "2026-03-02"));

    assert.deepEqual(
      await getCurrentStreak(account, new Date("2026-03-03T18:00:00Z")),
      { days: 2, listenedToday: false },
    );
  });

  it("turns to the next day at midnight in the time zone of the statistics", async () => {
    const account = await accountListening(atNoon("2026-03-02"));

    // 23:30 in UTC on 2 March is 00:30 on 3 March in Paris
    assert.deepEqual(
      await getCurrentStreak(account, new Date("2026-03-02T23:30:00Z")),
      { days: 1, listenedToday: false },
    );
  });

  it("is over once a whole day had no listen", async () => {
    const account = await accountListening(atNoon("2026-03-01", "2026-03-02"));

    assert.deepEqual(
      await getCurrentStreak(account, new Date("2026-03-04T18:00:00Z")),
      { days: 0, listenedToday: false },
    );
  });
});

describe("the parts of the day of a period", { skip: withoutDatabase }, () => {
  const { getPartOfDay, getPartsOfDay } = queries ?? {};
  const march = [parisDay("2026-03-01"), parisDay("2026-04-01")];

  it("hold the listens of their hours in the time zone of the statistics, the night across midnight", async () => {
    await catalog("dawn", "noon", "dusk", "late");
    // In UTC, an hour behind Paris
    const account = await accountListening([
      { song: "late", at: "2026-03-02T03:59:00Z" },
      { song: "dawn", at: "2026-03-02T04:00:00Z" },
      { song: "noon", at: "2026-03-02T10:00:00Z" },
      { song: "dusk", at: "2026-03-02T16:00:00Z" },
      { song: "late", at: "2026-03-02T21:00:00Z" },
      { song: "late", at: "2026-03-02T23:30:00Z" },
    ]);
    const parts = await getPartsOfDay(account, ...march);

    assert.deepEqual(
      parts.map(({ part, from, to, listens, songs, artists }) => ({
        part,
        hours: [from, to],
        listens,
        songs: songs.items.map(({ id, track }) => [id, track.name]),
        artists: artists.items.map(({ id, artist }) => [id, artist.name]),
      })),
      [
        {
          part: "morning",
          hours: [5, 11],
          listens: 1,
          songs: [["dawn", "dawn"]],
          artists: [["dawn-artist", "dawn"]],
        },
        {
          part: "afternoon",
          hours: [11, 17],
          listens: 1,
          songs: [["noon", "noon"]],
          artists: [["noon-artist", "noon"]],
        },
        {
          part: "evening",
          hours: [17, 22],
          listens: 1,
          songs: [["dusk", "dusk"]],
          artists: [["dusk-artist", "dusk"]],
        },
        {
          part: "night",
          hours: [22, 5],
          listens: 3,
          songs: [["late", "late"]],
          artists: [["late-artist", "late"]],
        },
      ],
    );
  });

  it("rank their songs by listens or by time, as the account measures them", async () => {
    await catalog("often", "long");
    const plays = [
      { song: "often", at: "2026-03-02T07:00:00Z", ms: MINUTE },
      { song: "often", at: "2026-03-03T07:00:00Z", ms: MINUTE },
      { song: "long", at: "2026-03-04T07:00:00Z", ms: 10 * MINUTE },
    ];
    const morningSongs = async (metricUsed) => {
      const [morning] = await getPartsOfDay(
        await accountListening(plays, { metricUsed }),
        ...march,
      );
      return morning.songs.items.map(({ id, listens, durationMs }) => [
        id,
        listens,
        durationMs,
      ]);
    };

    assert.deepEqual(await morningSongs("number"), [
      ["often", 2, 2 * MINUTE],
      ["long", 1, 10 * MINUTE],
    ]);
    assert.deepEqual(await morningSongs("duration"), [
      ["long", 1, 10 * MINUTE],
      ["often", 2, 2 * MINUTE],
    ]);
  });

  it("show their 5 songs listened the most first, and count them all", async () => {
    const songs = ["first", "second", "third", "fourth", "fifth", "sixth"];
    await catalog(...songs);
    // Each song but the sixth twice
    const account = await accountListening(
      songs.flatMap((song, i) =>
        [1, 2]
          .slice(0, song === "sixth" ? 1 : 2)
          .map((day) => ({ song, at: `2026-03-0${day}T0${i + 4}:00:00Z` })),
      ),
    );
    const [morning] = await getPartsOfDay(account, ...march);

    assert.equal(morning.songs.count, 6);
    assert.deepEqual(
      morning.songs.items.map(({ id }) => id),
      ["fifth", "first", "fourth", "second", "third"],
    );
  });

  it("list all the songs or the artists of a part, ranked as the tops rank them, the limit first", async () => {
    const songs = ["un", "deux", "trois"];
    await catalog(...songs);
    // At 08:00 in Paris, the first song 3 times, the second twice
    const account = await accountListening(
      songs.flatMap((song, i) =>
        Array.from({ length: 3 - i }, (_, day) => ({
          song,
          at: `2026-03-0${day + 2}T07:00:00Z`,
        })),
      ),
    );
    const listed = async (...args) => {
      const { count, items } = await getPartOfDay(account, ...march, ...args);
      return {
        count,
        items: items.map(({ id, track, artist }) => [
          id,
          (track ?? artist).name,
        ]),
      };
    };

    assert.deepEqual(await listed("morning", "songs"), {
      count: 3,
      items: [
        ["un", "un"],
        ["deux", "deux"],
        ["trois", "trois"],
      ],
    });
    assert.deepEqual(await listed("morning", "artists", 2), {
      count: 3,
      items: [
        ["un-artist", "un"],
        ["deux-artist", "deux"],
      ],
    });
    assert.deepEqual(await listed("evening", "songs"), { count: 0, items: [] });
  });
});

// 4 listens at noon in Paris on the Monday of each of 3 weeks, from a Monday
const hookFrom = (song, monday) =>
  [0, 7, 14].flatMap((days) => {
    const at = new Date(Date.parse(`${monday}T11:00:00Z`) + days * 86_400_000);
    return [0, 1, 2, 3].map((minutes) => ({
      song,
      at: new Date(at.getTime() + minutes * 5 * MINUTE).toISOString(),
    }));
  });

describe("the hooks of a period", { skip: withoutDatabase }, () => {
  const { getHooksOfPeriod } = queries ?? {};
  // Paris is 2 hours ahead of UTC from the end of March
  const march = [parisDay("2026-03-01"), new Date("2026-04-01T00:00:00+02:00")];
  let account;

  it("count the songs that hooked or came back in the period they start in", async () => {
    await catalog("sticky", "earlier", "again");
    account = await accountListening([
      // Known since December, a year before it is played again
      { song: "sticky", at: "2025-12-01T11:00:00Z" },
      ...hookFrom("sticky", "2026-03-02"),
      { song: "sticky", at: "2027-03-10T11:00:00Z" },
      // From February into March
      ...hookFrom("earlier", "2026-02-23"),
      // Back after 15 weeks without one
      ...hookFrom("again", "2025-11-03"),
      ...hookFrom("again", "2026-03-09"),
    ]);
    const hooks = await getHooksOfPeriod(
      account,
      ...march,
      new Date("2026-09-01T12:00:00Z"),
    );

    assert.equal(hooks.hooks, 2);
    assert.equal(hooks.comebacks, 1);
    assert.deepEqual(hooks.perStep, [
      { step: "2026-03", firsts: 1, clickedLate: 1, comebacks: 1 },
    ]);
    assert.deepEqual(
      hooks.songs.items.map(({ id, kind, start, weeks, plays, track }) => ({
        id,
        kind,
        start,
        weeks,
        plays,
        name: track.name,
      })),
      [
        {
          id: "sticky",
          kind: "first",
          start: "2026-03-02",
          weeks: 3,
          plays: 12,
          name: "sticky",
        },
        {
          id: "again",
          kind: "comeback",
          start: "2026-03-09",
          weeks: 3,
          plays: 12,
          name: "again",
        },
      ],
    );
  });

  it("count the ones that clicked late, how long they lasted and whether they were still played a year after", async () => {
    const hooks = await getHooksOfPeriod(
      account,
      ...march,
      new Date("2027-06-30T12:00:00Z"),
    );

    assert.equal(hooks.clickedLate, 1);
    assert.equal(hooks.averageWeeks, 3);
    // A comeback does not count
    assert.deepEqual(hooks.yearLater, { kept: 1, counted: 1 });
  });

  it("show a song once, by its strongest hook, and count each of its hooks", async () => {
    await catalog("twice");
    const twice = await accountListening([
      ...hookFrom("twice", "2026-01-05"),
      // Back 14 weeks after, played more
      ...hookFrom("twice", "2026-05-04"),
      { song: "twice", at: "2026-05-06T11:00:00Z" },
    ]);
    const hooks = await getHooksOfPeriod(
      twice,
      parisDay("2026-01-01"),
      parisDay("2026-07-01"),
      new Date("2026-09-01T12:00:00Z"),
    );

    assert.equal(hooks.hooks, 2);
    assert.equal(hooks.comebacks, 1);
    assert.equal(hooks.songs.count, 1);
    assert.deepEqual(
      hooks.songs.items.map(({ id, kind, plays }) => ({ id, kind, plays })),
      [{ id: "twice", kind: "comeback", plays: 13 }],
    );
  });

  it("count them per month of the period, from the first listen of the account up to today", async () => {
    await catalog("monthly");
    const monthly = await accountListening([
      ...hookFrom("monthly", "2026-01-05"),
      // Back 14 weeks after
      ...hookFrom("monthly", "2026-05-04"),
    ]);
    const hooks = await getHooksOfPeriod(
      monthly,
      parisDay("2025-07-01"),
      parisDay("2026-12-01"),
      new Date("2026-06-10T12:00:00Z"),
    );

    const none = { firsts: 0, clickedLate: 0, comebacks: 0 };
    assert.deepEqual(hooks.perStep, [
      { step: "2026-01", firsts: 1, clickedLate: 0, comebacks: 0 },
      { step: "2026-02", ...none },
      { step: "2026-03", ...none },
      { step: "2026-04", ...none },
      { step: "2026-05", firsts: 0, clickedLate: 0, comebacks: 1 },
      { step: "2026-06", ...none },
    ]);
  });

  it("count them per year past 24 months", async () => {
    await catalog("yearly");
    const yearly = await accountListening(hookFrom("yearly", "2026-01-05"));
    const perStep = async (now) =>
      (
        await getHooksOfPeriod(
          yearly,
          parisDay("2020-01-01"),
          parisDay("2030-01-01"),
          new Date(now),
        )
      ).perStep.map(({ step }) => step);

    // From January 2026 to December 2027, 24 months
    assert.equal((await perStep("2027-12-10T12:00:00Z")).length, 24);
    assert.deepEqual(await perStep("2028-01-10T12:00:00Z"), [
      "2026",
      "2027",
      "2028",
    ]);
  });
});

describe(
  "the route of the list of a part of the day",
  { skip: withoutDatabase },
  () => {
    const { InfosModel, Types, UserModel, createPrivateData, getPrivateData } =
      queries ?? {};

    before(async () => {
      await createPrivateData();
      await catalog("routed");
    });

    it("answers the songs or the artists of a part, and no part that is none", async () => {
      const { jwtPrivateKey } = await getPrivateData();
      const user = await UserModel.create({
        username: "parted",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default", timezone: "Europe/Paris" },
      });
      // 08:00 in Paris
      await InfosModel.create({
        owner: user._id,
        id: "routed",
        albumId: "routed-album",
        primaryArtistId: "routed-artist",
        artistIds: ["routed-artist"],
        durationMs: 3 * MINUTE,
        played_at: new Date("2026-03-02T07:00:00Z"),
      });
      const token = jwt.sign({ userId: user._id.toString() }, jwtPrivateKey);
      const [from, to] = [parisDay("2026-03-01"), parisDay("2026-03-15")].map(
        (date) => date.toISOString(),
      );
      const ask = (part, type) =>
        fetch(
          `${url}/spotify/habits/parts_of_day/${part}/${type}?start=${from}&end=${to}`,
          {
            headers: { cookie: `token=${token}` },
            signal: AbortSignal.timeout(3000),
          },
        );

      const response = await ask("morning", "artists");
      const { count, items } = await response.json();
      assert.equal(response.status, 200);
      assert.deepEqual(
        { count, items: items.map(({ id, artist }) => [id, artist.name]) },
        { count: 1, items: [["routed-artist", "routed"]] },
      );
      assert.equal((await ask("noon", "songs")).status, 400);
    });
  },
);
