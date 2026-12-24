import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const SPOTIFY = "https://api.spotify.com/v1";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

describe("the playlist routes", { skip: withoutDatabase }, () => {
  const { Types, UserModel, createPrivateData, getPrivateData } = queries ?? {};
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
});
