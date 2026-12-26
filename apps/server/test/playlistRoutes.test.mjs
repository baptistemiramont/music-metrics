import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const SPOTIFY = "https://api.spotify.com/v1";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

describe("the playlist routes", { skip: withoutDatabase }, () => {
  const {
    AlbumModel,
    ArtistModel,
    GlobalPreferencesModel,
    InfosModel,
    TrackModel,
    Types,
    UserModel,
    createPrivateData,
    getPrivateData,
  } = queries ?? {};
  const { fetch } = globalThis;
  let cookie;
  // The requests Spotify received, and those it fails, by their path
  let received;
  let failing;

  // Answers as Spotify does since February 2026: it creates a playlist, adds
  // items to one, and serves nothing else.
  const fakeSpotify = (path, body) => {
    received.push({ path, body });
    if (failing === path) {
      return Response.json({ error: { status: 500 } }, { status: 500 });
    }
    if (path === "/me/playlists") {
      return Response.json({ id: "created" }, { status: 201 });
    }
    return /^\/playlists\/\w+\/items$/.test(path)
      ? Response.json({ snapshot_id: "snapshot" }, { status: 201 })
      : Response.json({ error: { status: 404 } }, { status: 404 });
  };

  before(async () => {
    globalThis.fetch = async (input, init) =>
      String(input).startsWith(SPOTIFY)
        ? fakeSpotify(
            String(input).slice(SPOTIFY.length),
            JSON.parse(init.body),
          )
        : fetch(input, init);
    await createPrivateData();
    const { jwtPrivateKey } = await getPrivateData();
    const user = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      accessToken: "access",
      expiresIn: Date.now() + 60 * 60 * 1000,
      settings: { dateFormat: "default", timezone: "Europe/Paris" },
    });
    cookie = `token=${jwt.sign({ userId: user._id.toString() }, jwtPrivateKey)}`;
  });

  after(() => {
    globalThis.fetch = fetch;
  });

  beforeEach(() => {
    received = [];
    failing = undefined;
  });

  const create = async (body) => {
    const response = await fetch(`${url}/spotify/playlist/create`, {
      method: "POST",
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ type: "specific", ...body }),
      signal: AbortSignal.timeout(3000),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };

  it("create a private playlist of the songs in their order, each once, without the local files", async () => {
    const { status } = await create({
      name: "Forgotten songs",
      songIds: ["b", "local-file", "a", "b"],
    });

    assert.equal(status, 204);
    assert.equal(received[0].path, "/me/playlists");
    assert.equal(received[0].body.name, "Forgotten songs");
    assert.equal(received[0].body.public, false);
    assert.deepEqual(received.slice(1), [
      {
        path: "/playlists/created/items",
        body: { uris: ["spotify:track:b", "spotify:track:a"] },
      },
    ]);
  });

  it("add the songs to a playlist that exists", async () => {
    const { status } = await create({ playlistId: "mine", songIds: ["a"] });

    assert.equal(status, 204);
    assert.deepEqual(received, [
      { path: "/playlists/mine/items", body: { uris: ["spotify:track:a"] } },
    ]);
  });

  it("create nothing out of local files only", async () => {
    const { status, body } = await create({
      name: "Mine",
      songIds: ["local-file"],
    });

    assert.deepEqual(
      { status, body },
      { status: 400, body: { code: "NO_SPOTIFY_TRACKS" } },
    );
    assert.deepEqual(received, []);
  });

  it("tell when Spotify fails", async () => {
    failing = "/me/playlists";

    const { status } = await create({ name: "Mine", songIds: ["a"] });

    assert.equal(status, 500);
  });

  describe("for the affinity", () => {
    const listened = new Date("2026-03-02T09:00:00Z");
    let affinity;

    // A song only another account listened to
    before(async () => {
      const other = await UserModel.create({
        username: "other",
        spotifyId: new Types.ObjectId().toString(),
        settings: { dateFormat: "default", timezone: "Europe/Paris" },
      });
      await ArtistModel.create({ id: "singer", name: "Singer" });
      await AlbumModel.create({
        id: "album",
        name: "Album",
        artists: ["singer"],
      });
      await TrackModel.create({
        id: "theirs",
        name: "Theirs",
        album: "album",
        artists: ["singer"],
      });
      await InfosModel.create({
        owner: other._id,
        id: "theirs",
        albumId: "album",
        primaryArtistId: "singer",
        artistIds: ["singer"],
        durationMs: 180_000,
        played_at: listened,
      });
      affinity = {
        type: "affinity",
        name: "Ours",
        interval: { start: "2026-03-01", end: "2026-04-01" },
        nb: 10,
        userIds: [other._id.toString()],
        mode: "average",
      };
    });

    beforeEach(() => GlobalPreferencesModel.deleteMany());

    it("create a playlist from the listens of the accounts", async () => {
      await GlobalPreferencesModel.create({ allowAffinity: true });

      const { status } = await create(affinity);

      assert.equal(status, 204);
      assert.deepEqual(received.at(-1), {
        path: "/playlists/created/items",
        body: { uris: ["spotify:track:theirs"] },
      });
    });

    it("create nothing once an admin disabled it", async () => {
      await GlobalPreferencesModel.create({ allowAffinity: false });

      const { status, body } = await create(affinity);

      assert.deepEqual(
        { status, body },
        { status: 403, body: { code: "AFFINITY_NOT_ALLOWED" } },
      );
      assert.deepEqual(received, []);
    });

    it("answer as the tops of the affinity do once disabled", async () => {
      await GlobalPreferencesModel.create({ allowAffinity: false });

      const answers = await Promise.all(
        ["songs", "albums", "artists"].map(async (items) => {
          const response = await fetch(
            `${url}/spotify/collaborative/top/${items}`,
            { headers: { cookie }, signal: AbortSignal.timeout(3000) },
          );
          return { status: response.status, body: await response.json() };
        }),
      );

      assert.deepEqual(
        answers,
        Array(3).fill({ status: 403, body: { code: "AFFINITY_NOT_ALLOWED" } }),
      );
    });

    it("still create the other playlists once disabled", async () => {
      await GlobalPreferencesModel.create({ allowAffinity: false });

      const { status } = await create({ name: "Mine", songIds: ["a"] });

      assert.equal(status, 204);
    });
  });
});
