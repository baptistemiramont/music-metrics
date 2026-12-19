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
const UNIDENTIFIED = "local-unidentified";

// The songs, their albums and their artists, each named after its song
async function catalog(songs) {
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

// The listens of the owner: the song, the instant, 3 minutes each, by the
// song's own artist, removed or by a blacklisted artist when left says so
const listened = (owner, plays) =>
  queries.InfosModel.insertMany(
    plays.map(({ song, at, left }) => ({
      owner,
      id: song,
      albumId: `${song}-album`,
      primaryArtistId: `${song}-artist`,
      artistIds: [`${song}-artist`],
      durationMs: 3 * MINUTE,
      played_at: new Date(at),
      ...(left && { blacklistedBy: [left] }),
    })),
  );

// An account in Paris that made these listens
async function accountListening(
  plays,
  { metricUsed = "number", blacklistedArtists = [] } = {},
) {
  const account = {
    _id: new queries.Types.ObjectId(),
    settings: { metricUsed, timezone: "Europe/Paris", blacklistedArtists },
  };
  await listened(account._id, plays);
  return account;
}

// A listen of the song at noon in Paris on each of these days, in winter
const atNoon = (song, ...days) =>
  days.map((day) => ({ song, at: `${day}T11:00:00Z` }));

// The listening of n listens of 3 minutes
const times = (listens) => ({ listens, durationMs: listens * 3 * MINUTE });

describe("the exploration of a period", { skip: withoutDatabase }, () => {
  const { getExploration } = queries ?? {};

  it("is, in each step, the listening of the songs first heard in that same step", async () => {
    await catalog(["heard-before", "monday", "tuesday"]);
    const account = await accountListening([
      ...atNoon("heard-before", "2026-02-10", "2026-03-02", "2026-03-03"),
      ...atNoon("monday", "2026-03-02", "2026-03-03"),
      { song: "monday", at: "2026-03-02T15:00:00Z" },
      ...atNoon("tuesday", "2026-03-03"),
    ]);

    const steps = await getExploration(account, ...march, "day");

    assert.deepEqual(steps, [
      {
        _id: { year: 2026, month: 3, day: 2 },
        listened: times(3),
        newListened: times(2),
      },
      {
        _id: { year: 2026, month: 3, day: 3 },
        listened: times(3),
        newListened: times(1),
      },
    ]);
  });

  it("split in days of the time zone of the statistics", async () => {
    await catalog(["late-night", "next-morning"]);
    const account = await accountListening([
      // 23:30 in Paris on the 4th, the 4th in UTC too
      { song: "late-night", at: "2026-03-04T22:30:00Z" },
      // 00:30 in Paris on the 5th, still the 4th in UTC
      { song: "next-morning", at: "2026-03-04T23:30:00Z" },
      ...atNoon("late-night", "2026-03-05"),
    ]);

    const steps = await getExploration(account, ...march, "day");

    assert.deepEqual(steps, [
      {
        _id: { year: 2026, month: 3, day: 4 },
        listened: times(1),
        newListened: times(1),
      },
      {
        _id: { year: 2026, month: 3, day: 5 },
        listened: times(2),
        newListened: times(1),
      },
    ]);
  });

  it("is the listening of the songs first heard in the period when it is not split", async () => {
    await catalog(["february-song", "march-song"]);
    const account = await accountListening([
      ...atNoon("february-song", "2026-02-20", "2026-03-10"),
      ...atNoon("march-song", "2026-03-11", "2026-03-20"),
    ]);

    const steps = await getExploration(account, ...march, "all");

    assert.deepEqual(steps, [
      { _id: null, listened: times(3), newListened: times(2) },
    ]);
  });

  it("count the unidentified local files in the listening, never as new", async () => {
    await catalog(["identified"]);
    const account = await accountListening([
      ...atNoon("identified", "2026-03-06"),
      ...atNoon(UNIDENTIFIED, "2026-03-06"),
    ]);

    const steps = await getExploration(account, ...march, "month");

    assert.deepEqual(steps, [
      {
        _id: { year: 2026, month: 3 },
        listened: times(2),
        newListened: times(1),
      },
    ]);
  });

  it("leave out the removed listens and those of a blacklisted artist", async () => {
    await catalog(["kept-song", "removed-song", "shunned-song"]);
    const account = await accountListening(
      [
        ...atNoon("kept-song", "2026-03-07"),
        { ...atNoon("removed-song", "2026-03-07")[0], left: "listen" },
        { ...atNoon("shunned-song", "2026-03-07")[0], left: "artist" },
      ],
      { blacklistedArtists: ["shunned-song-artist"] },
    );

    const steps = await getExploration(account, ...march, "month");

    assert.deepEqual(steps, [
      {
        _id: { year: 2026, month: 3 },
        listened: times(1),
        newListened: times(1),
      },
    ]);
  });
});

describe(
  "the lasting discoveries of a period",
  { skip: withoutDatabase },
  () => {
    const { getLastingDiscoveries } = queries ?? {};

    const shown = ({ count, faded, tooSoon, items }) => ({
      count,
      faded,
      tooSoon,
      items: items.map(({ id, listens, firstListenedOn, artist }) => ({
        id,
        listens,
        firstListenedOn,
        name: artist.name,
      })),
    });

    it("are the artists first heard in it played 3 times from 3 months after, the others played 3 times faded", async () => {
      await catalog(["stayer", "almost", "passing", "known"]);
      const account = await accountListening([
        // 3 months after the 2nd of March is the 1st of June
        ...atNoon("stayer", "2026-03-02", "2026-03-03", "2026-06-01"),
        ...atNoon("stayer", "2026-06-02", "2026-07-01"),
        ...atNoon("almost", "2026-03-05", "2026-03-06", "2026-03-07"),
        ...atNoon("almost", "2026-06-10", "2026-06-11"),
        ...atNoon("passing", "2026-03-08", "2026-03-09"),
        ...atNoon("known", "2026-02-10", "2026-03-10", "2026-03-11"),
        ...atNoon("known", "2026-06-15", "2026-06-16", "2026-06-17"),
      ]);

      const lasting = await getLastingDiscoveries(
        account,
        ...march,
        parisDay("2026-09-01"),
      );

      assert.deepEqual(shown(lasting), {
        count: 1,
        faded: 1,
        tooSoon: 0,
        items: [
          {
            id: "stayer-artist",
            listens: 3,
            firstListenedOn: "2026-03-02",
            name: "stayer",
          },
        ],
      });
    });

    it("count the 3 months in days of the time zone of the statistics, whatever the hours", async () => {
      await catalog(["at-midnight"]);
      const account = await accountListening([
        ...atNoon("at-midnight", "2026-03-02", "2026-03-03"),
        // 23:30 on the 31st of May in Paris, 2 hours ahead of UTC in summer:
        // a day too soon
        { song: "at-midnight", at: "2026-05-31T21:30:00Z" },
        // 00:30 on the 1st of June in Paris, still the 31st of May in UTC
        { song: "at-midnight", at: "2026-05-31T22:30:00Z" },
        { song: "at-midnight", at: "2026-06-01T05:00:00Z" },
        { song: "at-midnight", at: "2026-06-01T06:00:00Z" },
      ]);

      const lasting = await getLastingDiscoveries(
        account,
        ...march,
        parisDay("2026-09-01"),
      );

      assert.deepEqual(
        lasting.items.map(({ id, listens }) => [id, listens]),
        [["at-midnight-artist", 3]],
      );
    });

    it("leave it too soon to tell until 4 months after the first listen, but for those already lasting", async () => {
      await catalog(["waiting", "early-stayer"]);
      const account = await accountListening([
        ...atNoon("waiting", "2026-03-03", "2026-03-04", "2026-03-05"),
        ...atNoon("early-stayer", "2026-03-02", "2026-03-03", "2026-06-01"),
        ...atNoon("early-stayer", "2026-06-02", "2026-06-03"),
      ]);

      // 4 months after the 3rd of March, 121 days, is the 2nd of July
      const onTheEve = await getLastingDiscoveries(
        account,
        ...march,
        parisDay("2026-07-01"),
      );
      const onTheDay = await getLastingDiscoveries(
        account,
        ...march,
        parisDay("2026-07-02"),
      );

      assert.deepEqual(
        [onTheEve, onTheDay].map(({ count, faded, tooSoon }) => ({
          count,
          faded,
          tooSoon,
        })),
        [
          { count: 1, faded: 0, tooSoon: 1 },
          { count: 1, faded: 1, tooSoon: 0 },
        ],
      );
    });

    it("rank the lasting ones by their listening from 3 months after, the limit first", async () => {
      await catalog(["loyal", "faithful"]);
      const account = await accountListening([
        ...atNoon("loyal", "2026-03-12", "2026-06-12", "2026-06-13"),
        ...atNoon("loyal", "2026-06-14", "2026-06-15"),
        ...atNoon("faithful", "2026-03-11", "2026-06-11", "2026-06-12"),
        ...atNoon("faithful", "2026-06-13"),
      ]);

      const lasting = await getLastingDiscoveries(
        account,
        ...march,
        parisDay("2026-09-01"),
        1,
      );

      assert.equal(lasting.count, 2);
      assert.deepEqual(
        lasting.items.map(({ id, listens }) => [id, listens]),
        [["loyal-artist", 4]],
      );
    });

    it("leave out the removed listens and a blacklisted artist", async () => {
      await catalog(["half-removed", "shunned"]);
      const account = await accountListening(
        [
          ...atNoon("half-removed", "2026-03-13", "2026-03-14", "2026-06-15"),
          ...atNoon("half-removed", "2026-06-16"),
          { ...atNoon("half-removed", "2026-06-17")[0], left: "listen" },
          ...["2026-03-13", "2026-06-15", "2026-06-16", "2026-06-17"].map(
            (day) => ({ ...atNoon("shunned", day)[0], left: "artist" }),
          ),
        ],
        { blacklistedArtists: ["shunned-artist"] },
      );

      const lasting = await getLastingDiscoveries(
        account,
        ...march,
        parisDay("2026-09-01"),
      );

      assert.deepEqual(
        { count: lasting.count, faded: lasting.faded },
        { count: 0, faded: 1 },
      );
    });
  },
);

describe(
  "the routes of the exploration and the lasting discoveries",
  { skip: withoutDatabase },
  () => {
    const { Types, UserModel, createPrivateData, getPrivateData } =
      queries ?? {};

    before(async () => {
      await createPrivateData();
      await catalog(["route-song"]);
    });

    // The answer of a route to an account logged in, that discovered a song
    // in March and played it again in June
    async function answer(path, query) {
      const { jwtPrivateKey } = await getPrivateData();
      const user = await UserModel.create({
        username: "explorer",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default", timezone: "Europe/Paris" },
      });
      await listened(
        user._id,
        atNoon("route-song", "2026-03-02", "2026-03-03", "2026-06-02"),
      );
      await listened(user._id, atNoon("route-song", "2026-06-03"));
      await listened(user._id, atNoon("route-song", "2026-06-04"));
      const token = jwt.sign({ userId: user._id.toString() }, jwtPrivateKey);
      const [start, end] = march.map((date) => date.toISOString());
      const response = await fetch(
        `${url}${path}?start=${start}&end=${end}&${query}`,
        {
          headers: { cookie: `token=${token}` },
          signal: AbortSignal.timeout(3000),
        },
      );
      return { status: response.status, body: await response.json() };
    }

    it("answer the exploration of each step of the period", async () => {
      const { status, body } = await answer(
        "/spotify/discoveries/exploration",
        "timeSplit=month",
      );

      assert.equal(status, 200);
      assert.deepEqual(body, [
        {
          _id: { year: 2026, month: 3 },
          listened: times(2),
          newListened: times(2),
        },
      ]);
    });

    it("answer the lasting discoveries of the period", async () => {
      const { status, body } = await answer(
        "/spotify/discoveries/lasting",
        "limit=10",
      );

      assert.equal(status, 200);
      assert.deepEqual(
        [body.count, body.items.map(({ id, listens }) => [id, listens])],
        [1, [["route-song-artist", 3]]],
      );
    });
  },
);
