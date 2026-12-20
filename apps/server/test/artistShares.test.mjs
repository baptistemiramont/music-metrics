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
const LOCAL = "local-unidentified";
const ARTISTS = ["a", "b", "c", "d", "e", "f", "g"];

// An account in Paris that listened at these instants, 3 minutes each unless
// told otherwise, to songs of these credited artists, the main one first. A
// listen can be removed or by a blacklisted artist.
function accountListening(
  plays,
  { metricUsed = "number", firstDayOfWeek } = {},
) {
  const { InfosModel, Types } = queries;
  const account = {
    _id: new Types.ObjectId(),
    settings: {
      metricUsed,
      timezone: "Europe/Paris",
      blacklistedArtists: [],
      ...(firstDayOfWeek && { firstDayOfWeek }),
    },
  };
  return InfosModel.insertMany(
    plays.map(({ artists, at, ms = 3 * MINUTE, left }) => ({
      owner: account._id,
      id: `${artists[0]}-song`,
      albumId: `${artists[0]}-album`,
      primaryArtistId: artists[0],
      artistIds: artists,
      durationMs: ms,
      played_at: new Date(at),
      ...(left && { blacklistedBy: [left] }),
    })),
  ).then(() => account);
}

// times listens of an artist alone, a minute apart from this instant
const listensOf = (artist, times, from, ms) =>
  Array.from({ length: times }, (_, k) => ({
    artists: [artist],
    at: new Date(Date.parse(from) + k * MINUTE).toISOString(),
    ms,
  }));

// The artists of each step and what they listened, as [id, listens]
const sharesOf = ({ steps }) =>
  steps.map(({ start, listens, artists }) => [
    start,
    listens,
    artists.map(({ artist, listens: of }) => [artist.id, of]),
  ]);

describe("the artist shares of a period", { skip: withoutDatabase }, () => {
  const { ArtistModel, getArtistShares } = queries ?? {};
  const spring = [parisDay("2026-01-01"), parisDay("2026-06-01")];

  before(() =>
    ArtistModel.insertMany(
      ARTISTS.map((id) => ({ id, name: `Artist ${id}`, images: [] })),
    ),
  );

  it("split the listens of each month among its 5 main artists the most listened to, the others counted in the month only", async () => {
    // 23:30 in UTC on 31 January is 00:30 on 1 February in Paris
    const account = await accountListening([
      ...listensOf("a", 6, "2026-01-05T12:00:00Z"),
      ...listensOf("b", 5, "2026-01-06T12:00:00Z"),
      ...listensOf("c", 4, "2026-01-07T12:00:00Z"),
      ...listensOf("d", 3, "2026-01-08T12:00:00Z"),
      ...listensOf("e", 2, "2026-01-09T12:00:00Z"),
      ...listensOf("f", 1, "2026-01-10T12:00:00Z"),
      ...listensOf("g", 1, "2026-01-31T23:30:00Z"),
      ...listensOf("g", 2, "2026-02-02T12:00:00Z"),
      ...listensOf("a", 1, "2026-02-03T12:00:00Z"),
    ]);

    const shares = await getArtistShares(account, ...spring);

    assert.equal(shares.step, "month");
    assert.deepEqual(sharesOf(shares), [
      [
        "2026-01-01",
        21,
        [
          ["a", 6],
          ["b", 5],
          ["c", 4],
          ["d", 3],
          ["e", 2],
        ],
      ],
      [
        "2026-02-01",
        4,
        [
          ["g", 3],
          ["a", 1],
        ],
      ],
    ]);
    assert.deepEqual(
      shares.steps.map(({ durationMs }) => durationMs),
      [21 * 3 * MINUTE, 4 * 3 * MINUTE],
    );
    assert.equal(shares.steps[0].artists[0].artist.name, "Artist a");
  });

  it("rank the artists of a step by their listening time when the account measures it", async () => {
    const account = await accountListening(
      [
        ...listensOf("a", 3, "2026-01-05T12:00:00Z"),
        ...listensOf("b", 1, "2026-01-06T12:00:00Z", 20 * MINUTE),
      ],
      { metricUsed: "duration" },
    );

    const shares = await getArtistShares(account, ...spring);

    assert.deepEqual(
      shares.steps[0].artists.map(({ artist, durationMs }) => [
        artist.id,
        durationMs,
      ]),
      [
        ["b", 20 * MINUTE],
        ["a", 9 * MINUTE],
      ],
    );
  });

  it("count a listen for its main artist only, and an unidentified local file in its step but in no top, without the removed listens", async () => {
    const account = await accountListening([
      { artists: ["a", "b"], at: "2026-01-05T12:00:00Z" },
      { artists: ["a", "b"], at: "2026-01-05T12:05:00Z" },
      { artists: ["b"], at: "2026-01-05T12:10:00Z" },
      ...listensOf(LOCAL, 3, "2026-01-06T12:00:00Z"),
      ...listensOf("d", 1, "2026-01-07T12:00:00Z"),
      ...listensOf("e", 1, "2026-01-07T13:00:00Z"),
      ...listensOf("f", 1, "2026-01-07T14:00:00Z"),
      { artists: ["c"], at: "2026-01-05T12:30:00Z", left: "listen" },
      { artists: ["c"], at: "2026-01-05T12:35:00Z", left: "artist" },
    ]);

    const shares = await getArtistShares(account, ...spring);

    assert.deepEqual(sharesOf(shares), [
      [
        "2026-01-01",
        9,
        [
          ["a", 2],
          ["b", 1],
          ["d", 1],
          ["e", 1],
          ["f", 1],
        ],
      ],
    ]);
  });

  it("go by day up to 14 days, by week from Monday up to 92 days, by month up to 800 days and by year past that, and not at all up to 2 days", async () => {
    // Wednesday 4 March 2026, its week starting on Monday 2 March
    const account = await accountListening(
      listensOf("a", 1, "2026-03-04T12:00:00Z"),
    );
    const stepsFrom = async (first, last) => {
      const { step, steps } = await getArtistShares(
        account,
        parisDay(first),
        parisDay(last),
      );
      return [step, steps.map(({ start }) => start)];
    };

    assert.deepEqual(await stepsFrom("2026-03-03", "2026-03-05"), [null, []]);
    assert.deepEqual(await stepsFrom("2026-03-01", "2026-03-15"), [
      "day",
      ["2026-03-04"],
    ]);
    assert.deepEqual(await stepsFrom("2026-02-15", "2026-03-15"), [
      "week",
      ["2026-03-02"],
    ]);
    // 92 days, then 800, outside of summer time
    assert.equal((await stepsFrom("2025-11-01", "2026-02-01"))[0], "week");
    assert.deepEqual(await stepsFrom("2026-01-01", "2026-07-01"), [
      "month",
      ["2026-03-01"],
    ]);
    assert.deepEqual(await stepsFrom("2024-01-01", "2026-03-11"), [
      "month",
      ["2026-03-01"],
    ]);
    assert.deepEqual(await stepsFrom("2023-01-01", "2026-07-01"), [
      "year",
      ["2026-01-01"],
    ]);
  });

  it("go by week from Sunday when the account starts its weeks on Sunday", async () => {
    // Wednesday 4 March 2026, its week starting on Sunday 1 March
    const account = await accountListening(
      listensOf("a", 1, "2026-03-04T12:00:00Z"),
      { firstDayOfWeek: "sunday" },
    );
    const { step, steps } = await getArtistShares(
      account,
      parisDay("2026-02-15"),
      parisDay("2026-03-15"),
    );

    assert.deepEqual(
      [step, steps.map(({ start }) => start)],
      ["week", ["2026-03-01"]],
    );
  });
});

describe("the route of the artist shares", { skip: withoutDatabase }, () => {
  const { ArtistModel, UserModel, createPrivateData, getPrivateData } =
    queries ?? {};

  before(() => createPrivateData());

  it("answers the artist shares of the period", async () => {
    const { jwtPrivateKey } = await getPrivateData();
    const user = await UserModel.create({
      username: "shared",
      spotifyId: new queries.Types.ObjectId().toString(),
      settings: { dateFormat: "default", timezone: "Europe/Paris" },
    });
    await ArtistModel.create({ id: "routed", name: "Routed", images: [] });
    await queries.InfosModel.create({
      owner: user._id,
      id: "routed-song",
      albumId: "routed-album",
      primaryArtistId: "routed",
      artistIds: ["routed"],
      durationMs: 3 * MINUTE,
      played_at: new Date("2026-03-04T12:00:00Z"),
    });
    const token = jwt.sign({ userId: user._id.toString() }, jwtPrivateKey);
    const [from, to] = [parisDay("2026-01-01"), parisDay("2026-07-01")].map(
      (date) => date.toISOString(),
    );

    const response = await fetch(
      `${url}/spotify/taste/artist_shares?start=${from}&end=${to}`,
      {
        headers: { cookie: `token=${token}` },
        signal: AbortSignal.timeout(3000),
      },
    );

    assert.equal(response.status, 200);
    assert.deepEqual(sharesOf(await response.json()), [
      ["2026-03-01", 1, [["routed", 1]]],
    ]);
  });
});
