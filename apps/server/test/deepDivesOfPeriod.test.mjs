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
const now = new Date("2026-09-01T12:00:00Z");
const MINUTE = 60_000;
const DAY = 86_400_000;

// The artists, each with a song and an album named after it
async function catalog(artists) {
  const { AlbumModel, ArtistModel, TrackModel } = queries;
  await ArtistModel.insertMany(
    artists.map((artist) => ({ id: artist, name: artist, images: [] })),
  );
  await AlbumModel.insertMany(
    artists.map((artist) => ({
      id: `${artist}-album`,
      name: artist,
      artists: [artist],
      images: [],
    })),
  );
  await TrackModel.insertMany(
    artists.map((artist) => ({
      id: `${artist}-song`,
      name: artist,
      duration_ms: 3 * MINUTE,
      album: `${artist}-album`,
      artists: [artist],
    })),
  );
}

// The listens of the owner: the instant and the credited artists, the main
// one first, 3 minutes each, removed or by a blacklisted artist when left
// says so
const listened = (owner, plays) =>
  queries.InfosModel.insertMany(
    plays.map(({ artists, at, left }) => ({
      owner,
      id: `${artists[0]}-song`,
      albumId: `${artists[0]}-album`,
      primaryArtistId: artists[0],
      artistIds: artists,
      durationMs: 3 * MINUTE,
      played_at: new Date(at),
      ...(left && { blacklistedBy: [left] }),
    })),
  );

// The listening a deep dive stands out of: 2 listens of the filler every
// Monday from June 2024 to the end of August 2026
const background = Array.from({ length: 117 }, (_, week) => {
  const at = Date.parse("2024-06-03T11:00:00Z") + week * 7 * DAY;
  return [0, 1].map((minutes) => ({
    artists: ["filler"],
    at: new Date(at + minutes * 5 * MINUTE).toISOString(),
  }));
}).flat();

// A deep dive into the artists: 4 listens on that Monday and the 2 after, at
// that time of day in UTC
const diveFrom = (artists, monday, time = "11:00") =>
  [0, 7, 14].flatMap((days) => {
    const at = Date.parse(`${monday}T${time}:00Z`) + days * DAY;
    return [0, 1, 2, 3].map((minutes) => ({
      artists,
      at: new Date(at + minutes * 5 * MINUTE).toISOString(),
    }));
  });

// An account in Paris that made these listens over the background
async function accountListening(plays, { blacklistedArtists = [] } = {}) {
  const account = {
    _id: new queries.Types.ObjectId(),
    settings: { timezone: "Europe/Paris", blacklistedArtists },
  };
  await listened(account._id, [...background, ...plays]);
  return account;
}

describe("the deep dives of a period", { skip: withoutDatabase }, () => {
  const { getDeepDives } = queries ?? {};

  before(() =>
    catalog([
      "filler",
      "diver",
      "returner",
      "again",
      "earlier",
      "twice",
      "once",
      "duet",
      "guest",
      "banned",
      "gone",
      "midnight",
      "lately",
    ]),
  );

  it("are the artists whose first deep dive, or one after half a year without, starts in it", async () => {
    const account = await accountListening([
      ...diveFrom(["diver"], "2026-03-02"),
      // Back over a year after its first deep dive
      ...diveFrom(["returner"], "2025-01-06"),
      ...diveFrom(["returner"], "2026-03-09"),
      // Again 6 weeks after a deep dive in January, which counts nowhere
      ...diveFrom(["again"], "2026-01-05"),
      ...diveFrom(["again"], "2026-03-16"),
      // From February into March
      ...diveFrom(["earlier"], "2026-02-23"),
    ]);
    const dives = await getDeepDives(account, ...march, now);

    assert.equal(dives.count, 2);
    assert.deepEqual(
      dives.items.map(({ id, kind, start, weeks, plays, artist }) => ({
        id,
        kind,
        start,
        weeks,
        plays,
        name: artist.name,
      })),
      [
        {
          id: "diver",
          kind: "first",
          start: "2026-03-02",
          weeks: 3,
          plays: 12,
          name: "diver",
        },
        {
          id: "returner",
          kind: "comeback",
          start: "2026-03-09",
          weeks: 3,
          plays: 12,
          name: "returner",
        },
      ],
    );
  });

  it("show an artist once, by its strongest deep dive, the limit first", async () => {
    const account = await accountListening([
      ...diveFrom(["twice"], "2025-09-01"),
      // Back 28 weeks after, played more
      ...diveFrom(["twice"], "2026-04-06"),
      { artists: ["twice"], at: "2026-04-07T11:00:00Z" },
      ...diveFrom(["once"], "2026-02-02"),
    ]);
    const year = [parisDay("2025-07-01"), parisDay("2026-07-01")];
    const dives = await getDeepDives(account, ...year, now);

    assert.equal(dives.count, 2);
    assert.deepEqual(
      dives.items.map(({ id, kind, plays }) => ({ id, kind, plays })),
      [
        { id: "twice", kind: "comeback", plays: 13 },
        { id: "once", kind: "first", plays: 12 },
      ],
    );
    const first = await getDeepDives(account, ...year, now, 1);
    assert.equal(first.count, 2);
    assert.deepEqual(
      first.items.map(({ id }) => id),
      ["twice"],
    );
  });

  it("count the featured artists", async () => {
    const account = await accountListening(
      diveFrom(["duet", "guest"], "2026-03-02"),
    );
    const dives = await getDeepDives(account, ...march, now);

    assert.deepEqual(
      dives.items.map(({ id }) => id),
      ["duet", "guest"],
    );
  });

  it("leave out the removed listens and the blacklisted artists", async () => {
    const account = await accountListening(
      [
        ...diveFrom(["gone"], "2026-03-02").map((play) => ({
          ...play,
          left: "listen",
        })),
        ...diveFrom(["banned"], "2026-03-02").map((play) => ({
          ...play,
          left: "artist",
        })),
        // Featured on a dive of the duet, yet blacklisted
        ...diveFrom(["duet", "banned"], "2026-03-09"),
      ],
      { blacklistedArtists: ["banned"] },
    );
    const dives = await getDeepDives(account, ...march, now);

    assert.deepEqual(
      dives.items.map(({ id }) => id),
      ["duet"],
    );
  });

  it("carry the listens of each week from 4 weeks before the deep dive to its last", async () => {
    const account = await accountListening([
      // Weeks start on Sunday: this Monday is 2 weeks before the dive's
      { artists: ["diver"], at: "2026-02-16T11:00:00Z" },
      ...diveFrom(["diver"], "2026-03-02"),
    ]);
    const [dive] = (await getDeepDives(account, ...march, now)).items;

    assert.deepEqual(dive.curve, [0, 0, 1, 0, 4, 4, 4]);
  });

  it("start on a day of the time zone of the statistics", async () => {
    // 23:30 in UTC on Saturday 28 February is 00:30 on 1 March in Paris
    const account = await accountListening(
      diveFrom(["midnight"], "2026-02-28", "23:30"),
    );
    const dives = await getDeepDives(account, ...march, now);

    assert.deepEqual(
      dives.items.map(({ id, start }) => ({ id, start })),
      [{ id: "midnight", start: "2026-03-01" }],
    );
  });

  it("tell whether the deep dive may go on", async () => {
    const account = await accountListening([
      ...diveFrom(["diver"], "2026-03-02"),
      // Its last week is the week of now
      ...diveFrom(["lately"], "2026-08-17"),
    ]);
    const dives = await getDeepDives(
      account,
      parisDay("2026-01-01"),
      parisDay("2026-09-01"),
      now,
    );

    assert.deepEqual(
      dives.items.map(({ id, ongoing }) => ({ id, ongoing })),
      [
        { id: "diver", ongoing: false },
        { id: "lately", ongoing: true },
      ],
    );
  });
});

describe("the route of the deep dives", { skip: withoutDatabase }, () => {
  const { Types, UserModel, createPrivateData, getPrivateData } = queries ?? {};

  before(async () => {
    await createPrivateData();
    await catalog(["route-filler", "route-diver", "route-other"]);
  });

  it("answers the artists the account dove into in the period, the limit first", async () => {
    const { jwtPrivateKey } = await getPrivateData();
    const user = await UserModel.create({
      username: "diver",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default", timezone: "Europe/Paris" },
    });
    await listened(user._id, [
      ...background.map((play) => ({ ...play, artists: ["route-filler"] })),
      ...diveFrom(["route-diver"], "2026-03-02"),
      { artists: ["route-diver"], at: "2026-03-03T11:00:00Z" },
      ...diveFrom(["route-other"], "2026-03-09"),
    ]);
    const token = jwt.sign({ userId: user._id.toString() }, jwtPrivateKey);
    const [from, to] = march.map((date) => date.toISOString());
    const response = await fetch(
      `${url}/spotify/discoveries/dives?start=${from}&end=${to}&limit=1`,
      {
        headers: { cookie: `token=${token}` },
        signal: AbortSignal.timeout(3000),
      },
    );
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.count, 2);
    assert.deepEqual(
      body.items.map(({ id, kind, start, weeks, plays, curve, artist }) => ({
        id,
        kind,
        start,
        weeks,
        plays,
        curve,
        name: artist.name,
      })),
      [
        {
          id: "route-diver",
          kind: "first",
          start: "2026-03-02",
          weeks: 3,
          plays: 13,
          curve: [0, 0, 0, 0, 5, 4, 4],
          name: "route-diver",
        },
      ],
    );
  });
});
