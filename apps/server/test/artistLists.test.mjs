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
  ["b-side", "single", ["band"]],
  ["duet", "other-album", ["singer", "band"]],
  ["solo", "other-album", ["singer"]],
  ["demo", "unknown-album", ["newcomer"]],
];

// Listens of each song, [song, album played from, times], credited like
// their song. blacklistedBy marks them all.
const listensOf = (rows, blacklistedBy) =>
  rows.flatMap(([id, albumId, times]) => {
    const [, , artistIds] = SONGS.find(([song]) => song === id);
    return Array.from({ length: times }, (_, i) => ({
      id,
      albumId,
      primaryArtistId: artistIds[0],
      artistIds,
      durationMs: 180_000,
      played_at: new Date(Date.UTC(2026, 5, 1 + i)),
      ...(blacklistedBy && { blacklistedBy: [blacklistedBy] }),
    }));
  });

// The songs and their albums, stored once by the first suite that needs them:
// a hook at the root of the file may run before the database is emptied.
let catalog;
const storeCatalog = () => {
  catalog ??= (async () => {
    await queries.TrackModel.insertMany(
      SONGS.map(([id, album, artists]) => ({ id, name: id, album, artists })),
    );
    await queries.AlbumModel.insertMany(
      ["album", "single", "other-album", "compilation"].map((id) => ({
        id,
        name: id,
        images: [],
      })),
    );
  })();
  return catalog;
};

// The song or the album of each item, with its listens
const songsOf = ({ count, items }) => ({
  count,
  items: items.map(({ track, listens }) => [track.id, listens]),
});
const albumsOf = ({ count, items }) => ({
  count,
  items: items.map(({ album, listens }) => [album.id, listens]),
});

describe(
  "the songs and the albums of an artist",
  { skip: withoutDatabase },
  () => {
    const { InfosModel, Types, getArtistAlbums, getArtistSongs } =
      queries ?? {};

    before(() => storeCatalog());

    // An account that listened to these listens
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

    it("ranks the songs of an artist by their listens, the ones they are featured on included, and counts them all", async () => {
      const account = await accountListening(
        listensOf([
          ["hit", "album", 4],
          ["duet", "other-album", 3],
          ["deep-cut", "album", 2],
          ["b-side", "single", 1],
          ["solo", "other-album", 5],
        ]),
      );

      const songs = await getArtistSongs(account, "band", 2);

      assert.deepEqual(songsOf(songs), {
        count: 4,
        items: [
          ["hit", 4],
          ["duet", 3],
        ],
      });
    });

    it("lists all the songs without a limit, those as listened in the same order as within it", async () => {
      const account = await accountListening(
        listensOf([
          ["hit", "album", 2],
          ["deep-cut", "album", 2],
          ["b-side", "single", 2],
        ]),
      );

      const first = await getArtistSongs(account, "band", 2);
      const all = await getArtistSongs(account, "band");

      assert.deepEqual(songsOf(all), {
        count: 3,
        items: [
          ["b-side", 2],
          ["deep-cut", 2],
          ["hit", 2],
        ],
      });
      assert.deepEqual(first.items, all.items.slice(0, 2));
    });

    it("ranks the albums the songs of an artist were played from, and counts them all", async () => {
      const account = await accountListening(
        listensOf([
          ["hit", "album", 2],
          ["deep-cut", "album", 2],
          ["hit", "compilation", 1],
          ["duet", "other-album", 3],
          ["b-side", "single", 1],
        ]),
      );

      const first = await getArtistAlbums(account, "band", 2);
      const all = await getArtistAlbums(account, "band");

      assert.deepEqual(albumsOf(first), {
        count: 4,
        items: [
          ["album", 4],
          ["other-album", 3],
        ],
      });
      assert.deepEqual(albumsOf(all).items, [
        ["album", 4],
        ["other-album", 3],
        ["compilation", 1],
        ["single", 1],
      ]);
    });

    it("leaves out the removed listens and keeps those of a blacklisted artist", async () => {
      const account = await accountListening([
        ...listensOf([["hit", "album", 2]]),
        ...listensOf([["deep-cut", "album", 3]], "artist"),
        ...listensOf([["b-side", "single", 4]], "listen"),
      ]);

      const songs = await getArtistSongs(account, "band");
      const albums = await getArtistAlbums(account, "band");

      assert.deepEqual(songsOf(songs), {
        count: 2,
        items: [
          ["deep-cut", 3],
          ["hit", 2],
        ],
      });
      assert.deepEqual(albumsOf(albums), { count: 1, items: [["album", 5]] });
    });
  },
);

describe(
  "the routes of the songs and the albums of an artist",
  { skip: withoutDatabase },
  () => {
    const { InfosModel, Types, UserModel, createPrivateData, getPrivateData } =
      queries ?? {};

    before(() => storeCatalog());
    before(() => createPrivateData());

    const BAND_LISTENS = [
      ["hit", "album", 3],
      ["deep-cut", "album", 2],
      ["b-side", "single", 1],
    ];

    // The answer of a route to an account with these listens, logged in
    async function answer(path, rows = BAND_LISTENS) {
      const { jwtPrivateKey } = await getPrivateData();
      const user = await UserModel.create({
        username: "listener",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default", timezone: "Europe/Paris" },
      });
      await InfosModel.insertMany(
        listensOf(rows).map((listen) => ({ owner: user._id, ...listen })),
      );
      const token = jwt.sign({ userId: user._id.toString() }, jwtPrivateKey);
      const response = await fetch(`${url}${path}`, {
        headers: { cookie: `token=${token}` },
        signal: AbortSignal.timeout(3000),
      });
      return { status: response.status, body: await response.json() };
    }

    it("answer the first songs, each with its album, and how many there are", async () => {
      const { status, body } = await answer("/artist/band/songs?limit=2");

      assert.equal(status, 200);
      assert.deepEqual(
        {
          count: body.count,
          items: body.items.map(({ track, listens }) => [
            track.id,
            track.album.id,
            listens,
          ]),
        },
        {
          count: 3,
          items: [
            ["hit", "album", 3],
            ["deep-cut", "album", 2],
          ],
        },
      );
    });

    it("answer all the albums without a limit", async () => {
      const { status, body } = await answer("/artist/band/albums");

      assert.equal(status, 200);
      assert.deepEqual(albumsOf(body), {
        count: 2,
        items: [
          ["album", 5],
          ["single", 1],
        ],
      });
    });

    it("answer the stats of an artist listened to on an album that is not known", async () => {
      await queries.ArtistModel.create({ id: "newcomer", name: "newcomer" });

      const { status, body } = await answer("/artist/newcomer/stats", [
        ["demo", "unknown-album", 2],
      ]);

      assert.equal(status, 200);
      assert.equal(body.total.count, 2);
      assert.equal(body.firstLast, undefined);
    });

    it("turn down a limit that is not one", async () => {
      const { status } = await answer("/artist/band/songs?limit=0");

      assert.equal(status, 400);
    });
  },
);
