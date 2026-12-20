import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

// A Saturday: its week started on Monday 14 December
const NOW = new Date("2026-12-19T10:00:00Z");

// Listens of songs, each [song, album played from, "YYYY-MM-DD", times],
// played at noon (UTC) of their day. blacklistedBy marks them all.
const listensOf = (rows, blacklistedBy) =>
  rows.flatMap(([id, albumId, day, times = 1]) =>
    Array.from({ length: times }, () => ({
      id,
      albumId,
      primaryArtistId: "band",
      artistIds: ["band"],
      durationMs: 180_000,
      played_at: new Date(`${day}T12:00:00Z`),
      ...(blacklistedBy && { blacklistedBy: [blacklistedBy] }),
    })),
  );

describe(
  "the timelines of a song and an album",
  { skip: withoutDatabase },
  () => {
    const { InfosModel, Types, getSongTimeline, getAlbumTimeline } =
      queries ?? {};

    // An account that listened to these listens, in Paris
    async function accountListening(listens, { firstDayOfWeek } = {}) {
      const account = {
        _id: new Types.ObjectId(),
        settings: {
          nbElements: 10,
          metricUsed: "number",
          timezone: "Europe/Paris",
          blacklistedArtists: [],
          ...(firstDayOfWeek && { firstDayOfWeek }),
        },
      };
      await InfosModel.insertMany(
        listens.map((listen) => ({ owner: account._id, ...listen })),
      );
      return account;
    }

    it("counts in the months of a song its listens from every album", async () => {
      const account = await accountListening(
        listensOf([
          ["hit", "album", "2026-06-01"],
          ["hit", "single", "2026-06-02"],
          ["deep-cut", "album", "2026-06-03"],
          ["hit", "album", "2026-07-01"],
        ]),
      );

      const { months } = await getSongTimeline(account, "hit", NOW);

      assert.deepEqual(months, [
        { _id: { year: 2026, month: 6 }, plays: 2, durationMs: 360_000 },
        { _id: { year: 2026, month: 7 }, plays: 1, durationMs: 180_000 },
      ]);
    });

    it("finds the hooks of a song in its weeks, which run to this week", async () => {
      // 4 listens on 3 Mondays in a row: a hook of 12 listens
      const account = await accountListening(
        listensOf([
          ["hit", "album", "2026-06-01", 4],
          ["hit", "album", "2026-06-08", 4],
          ["hit", "album", "2026-06-15", 4],
          ["hit", "album", "2026-09-07"],
        ]),
      );

      const { weeks } = await getSongTimeline(account, "hit", NOW);

      assert.equal(weeks.firstWeek, "2026-06-01");
      // From the week of 1 June to the week of 14 December
      assert.equal(weeks.weeks.length, 29);
      assert.deepEqual(weeks.weeks.slice(0, 4), [4, 4, 4, 0]);
      assert.deepEqual(weeks.hooks, [
        {
          kind: "first",
          start: "2026-06-01",
          weeks: 3,
          plays: 12,
          ongoing: false,
        },
      ]);
    });

    it("counts the weeks of a song from Sunday when the account starts its weeks on Sunday", async () => {
      // A Sunday and the Monday after it
      const account = await accountListening(
        listensOf([
          ["hit", "album", "2026-06-07"],
          ["hit", "album", "2026-06-08"],
        ]),
        { firstDayOfWeek: "sunday" },
      );

      const { weeks } = await getSongTimeline(account, "hit", NOW);

      assert.equal(weeks.firstWeek, "2026-06-07");
      assert.deepEqual(weeks.weeks.slice(0, 2), [2, 0]);
    });

    it("leaves out the removed listens of a song and keeps those of a blacklisted artist", async () => {
      const account = await accountListening([
        ...listensOf([["hit", "album", "2026-06-01"]]),
        ...listensOf([["hit", "album", "2026-06-02"]], "artist"),
        ...listensOf([["hit", "album", "2026-07-01", 3]], "listen"),
      ]);

      const { months } = await getSongTimeline(account, "hit", NOW);

      assert.deepEqual(months, [
        { _id: { year: 2026, month: 6 }, plays: 2, durationMs: 360_000 },
      ]);
    });

    it("counts in the months of an album only the listens played from it", async () => {
      const account = await accountListening(
        listensOf([
          ["hit", "album", "2026-06-01"],
          ["hit", "single", "2026-06-02"],
          ["deep-cut", "album", "2026-06-03"],
          ["hit", "album", "2026-07-01"],
        ]),
      );

      const { months } = await getAlbumTimeline(account, "album", NOW);

      assert.deepEqual(months, [
        { _id: { year: 2026, month: 6 }, plays: 2, durationMs: 360_000 },
        { _id: { year: 2026, month: 7 }, plays: 1, durationMs: 180_000 },
      ]);
    });

    it("gives an album its weeks alone", async () => {
      const account = await accountListening(
        listensOf([
          ["hit", "album", "2026-06-01", 4],
          ["deep-cut", "album", "2026-06-08", 4],
          ["hit", "album", "2026-06-15", 4],
        ]),
      );

      const { weeks } = await getAlbumTimeline(account, "album", NOW);

      assert.deepEqual(Object.keys(weeks).sort(), ["firstWeek", "weeks"]);
      assert.equal(weeks.firstWeek, "2026-06-01");
      assert.deepEqual(weeks.weeks.slice(0, 4), [4, 4, 4, 0]);
    });

    it("is null for a song or an album never listened to", async () => {
      const account = await accountListening(
        listensOf([["hit", "album", "2026-06-01"]]),
      );

      assert.equal(await getSongTimeline(account, "deep-cut", NOW), null);
      assert.equal(await getAlbumTimeline(account, "single", NOW), null);
    });
  },
);

describe("the routes of the timelines", { skip: withoutDatabase }, () => {
  const {
    InfosModel,
    TrackModel,
    Types,
    UserModel,
    createPrivateData,
    getPrivateData,
  } = queries ?? {};

  before(async () => {
    await createPrivateData();
    // The single, merged into the album version, which holds its listens
    await TrackModel.insertMany([
      { id: "hit", name: "Hit", album: "album", artists: ["band"] },
      {
        id: "hit-single",
        name: "Hit",
        album: "single",
        artists: ["band"],
        mergedInto: "hit",
      },
    ]);
  });

  // The answer of a route to an account that played the song, logged in
  async function answer(path) {
    const { jwtPrivateKey } = await getPrivateData();
    const user = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default", timezone: "Europe/Paris" },
    });
    await InfosModel.insertMany(
      listensOf([
        ["hit", "album", "2026-06-01"],
        ["hit", "single", "2026-06-02"],
      ]).map((listen) => ({ owner: user._id, ...listen })),
    );
    const token = jwt.sign({ userId: user._id.toString() }, jwtPrivateKey);
    const response = await fetch(`${url}${path}`, {
      headers: { cookie: `token=${token}` },
      signal: AbortSignal.timeout(3000),
    });
    return { status: response.status, body: await response.json() };
  }

  it("answer for a merged version with its song", async () => {
    const { status, body } = await answer("/track/hit-single/timeline");

    assert.equal(status, 200);
    assert.deepEqual(body.months, [
      { _id: { year: 2026, month: 6 }, plays: 2, durationMs: 360_000 },
    ]);
  });

  it("say when the song or the album was never listened to", async () => {
    const song = await answer("/track/deep-cut/timeline");
    const album = await answer("/album/another-album/timeline");

    assert.deepEqual(song.body, { code: "NEVER_LISTENED" });
    assert.deepEqual(album.body, { code: "NEVER_LISTENED" });
  });
});
