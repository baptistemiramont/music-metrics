import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

// The songs listened to, each [song, its album, its credited artists]
const SONGS = [
  ["hit", "album", ["band"]],
  ["deep-cut", "album", ["band"]],
  ["duet", "other-album", ["singer", "band"]],
  ["solo", "other-album", ["singer"]],
];

// Listens, each [song, album played from, instant, minutes listened], credited
// like their song. blacklistedBy marks them all.
const listensOf = (rows, blacklistedBy) =>
  rows.map(([id, albumId, at, minutes = 3]) => {
    const [, , artistIds] = SONGS.find(([song]) => song === id);
    return {
      id,
      albumId,
      primaryArtistId: artistIds[0],
      artistIds,
      durationMs: minutes * 60_000,
      played_at: new Date(at),
      ...(blacklistedBy && { blacklistedBy: [blacklistedBy] }),
    };
  });

// The songs and their albums, stored once by the first suite that needs them:
// a hook at the root of the file may run before the database is emptied.
let catalog;
const storeCatalog = () => {
  catalog ??= (async () => {
    await queries.TrackModel.insertMany([
      ...SONGS.map(([id, album, artists]) => ({
        id,
        name: id,
        album,
        artists,
      })),
      // The single, merged into the album version, which holds its listens
      {
        id: "hit-single",
        name: "hit",
        album: "single",
        artists: ["band"],
        mergedInto: "hit",
      },
    ]);
    await queries.AlbumModel.insertMany(
      ["album", "single", "other-album"].map((id) => ({
        id,
        name: id,
        images: [],
      })),
    );
  })();
  return catalog;
};

// The first page, the latest first
const LATEST = { offset: 0, number: 20, sort: "date", order: "desc" };

// The song and the instant of each listen of a page
const played = (listens) =>
  listens.map((listen) => [listen.id, listen.played_at.toISOString()]);

describe(
  "the listens of an artist, an album or a song",
  { skip: withoutDatabase },
  () => {
    const {
      InfosModel,
      Types,
      getAlbumListens,
      getArtistListens,
      getSongListens,
    } = queries ?? {};

    before(() => storeCatalog());

    // An account that listened to these listens, in Paris
    async function accountListening(listens) {
      const account = {
        _id: new Types.ObjectId(),
        settings: { timezone: "Europe/Paris", blacklistedArtists: [] },
      };
      await InfosModel.insertMany(
        listens.map((listen) => ({ owner: account._id, ...listen })),
      );
      return account;
    }

    it("gives an artist the latest first, with the songs they are featured on", async () => {
      const account = await accountListening(
        listensOf([
          ["hit", "album", "2026-06-01T12:00:00Z"],
          ["duet", "other-album", "2026-06-03T12:00:00Z"],
          ["solo", "other-album", "2026-06-04T12:00:00Z"],
          ["deep-cut", "album", "2026-06-02T12:00:00Z"],
        ]),
      );

      const listens = await getArtistListens(account, "band", LATEST);

      assert.deepEqual(played(listens), [
        ["duet", "2026-06-03T12:00:00.000Z"],
        ["deep-cut", "2026-06-02T12:00:00.000Z"],
        ["hit", "2026-06-01T12:00:00.000Z"],
      ]);
    });

    it("keeps the month asked, as it starts and ends in the time zone of the statistics", async () => {
      const account = await accountListening(
        listensOf([
          // 00:30 on 1 June in Paris
          ["hit", "album", "2026-05-31T22:30:00Z"],
          ["hit", "album", "2026-06-15T12:00:00Z"],
          // 00:30 on 1 July in Paris
          ["hit", "album", "2026-06-30T22:30:00Z"],
          // 23:30 on 31 May in Paris
          ["hit", "album", "2026-05-31T21:30:00Z"],
        ]),
      );

      const listens = await getArtistListens(account, "band", {
        ...LATEST,
        month: "2026-06",
      });

      assert.deepEqual(played(listens), [
        ["hit", "2026-06-15T12:00:00.000Z"],
        ["hit", "2026-05-31T22:30:00.000Z"],
      ]);
    });

    it("leaves out the removed listens of a song and keeps those of a blacklisted artist", async () => {
      const account = await accountListening([
        ...listensOf([["hit", "album", "2026-06-01T12:00:00Z"]]),
        ...listensOf([["hit", "single", "2026-06-02T12:00:00Z"]], "artist"),
        ...listensOf([["hit", "album", "2026-06-03T12:00:00Z"]], "listen"),
        ...listensOf([["deep-cut", "album", "2026-06-04T12:00:00Z"]]),
      ]);

      const listens = await getSongListens(account, "hit", LATEST);

      assert.deepEqual(played(listens), [
        ["hit", "2026-06-02T12:00:00.000Z"],
        ["hit", "2026-06-01T12:00:00.000Z"],
      ]);
    });

    it("gives an album only the listens played from it", async () => {
      const account = await accountListening(
        listensOf([
          ["hit", "album", "2026-06-01T12:00:00Z"],
          ["hit", "single", "2026-06-02T12:00:00Z"],
          ["deep-cut", "album", "2026-06-03T12:00:00Z"],
        ]),
      );

      const listens = await getAlbumListens(account, "album", LATEST);

      assert.deepEqual(played(listens), [
        ["deep-cut", "2026-06-03T12:00:00.000Z"],
        ["hit", "2026-06-01T12:00:00.000Z"],
      ]);
    });

    it("sorts by the time listened, the latest first among those as long, from the offset on", async () => {
      const account = await accountListening(
        listensOf([
          ["hit", "album", "2026-06-01T12:00:00Z", 1],
          ["hit", "album", "2026-06-02T12:00:00Z", 4],
          ["hit", "album", "2026-06-03T12:00:00Z", 2],
          ["hit", "album", "2026-06-04T12:00:00Z", 4],
        ]),
      );

      const listens = await getSongListens(account, "hit", {
        offset: 1,
        number: 2,
        sort: "duration",
        order: "desc",
      });

      assert.deepEqual(played(listens), [
        ["hit", "2026-06-02T12:00:00.000Z"],
        ["hit", "2026-06-03T12:00:00.000Z"],
      ]);
    });
  },
);

describe(
  "the routes of the listens of an item",
  { skip: withoutDatabase },
  () => {
    const { InfosModel, Types, UserModel, createPrivateData, getPrivateData } =
      queries ?? {};

    before(() => storeCatalog());
    before(() => createPrivateData());

    // The answer of a route to an account that played the song from the album
    // and from the single, logged in
    async function answer(path) {
      const { jwtPrivateKey } = await getPrivateData();
      const user = await UserModel.create({
        username: "listener",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default", timezone: "Europe/Paris" },
      });
      await InfosModel.insertMany(
        listensOf([
          ["hit", "album", "2026-06-01T12:00:00Z"],
          ["hit", "single", "2026-06-02T12:00:00Z"],
        ]).map((listen) => ({ owner: user._id, ...listen })),
      );
      const token = jwt.sign({ userId: user._id.toString() }, jwtPrivateKey);
      const response = await fetch(`${url}${path}`, {
        headers: { cookie: `token=${token}` },
        signal: AbortSignal.timeout(3000),
      });
      return { status: response.status, body: await response.json() };
    }

    it("answer for a merged version with the listens of its song, each with the album it was played from", async () => {
      const { status, body } = await answer(
        "/track/hit-single/listens?number=20&offset=0",
      );

      assert.equal(status, 200);
      assert.deepEqual(
        body.map((listen) => [
          listen.track.id,
          listen.album.id,
          listen.played_at,
        ]),
        [
          ["hit", "single", "2026-06-02T12:00:00.000Z"],
          ["hit", "album", "2026-06-01T12:00:00.000Z"],
        ],
      );
    });

    it("turn down a month that is not one", async () => {
      const { status } = await answer(
        "/album/album/listens?number=20&offset=0&month=2026-13",
      );

      assert.equal(status, 400);
    });
  },
);
