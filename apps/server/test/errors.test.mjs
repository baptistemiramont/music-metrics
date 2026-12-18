import assert from "node:assert/strict";
import { describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

describe("the server", { skip: withoutDatabase }, () => {
  const { Types, UserModel, createPrivateData, getPrivateData } = queries ?? {};

  // An account that shares its statistics by a public link, and its cookie
  // once logged in.
  const newAccount = async () => {
    await createPrivateData();
    const { jwtPrivateKey } = await getPrivateData();
    const user = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      publicToken: "public",
      settings: { dateFormat: "default" },
    });
    return `token=${jwt.sign({ userId: user._id.toString() }, jwtPrivateKey)}`;
  };

  const answer = async (path, init = {}) => {
    const response = await fetch(`${url}${path}`, {
      ...init,
      signal: AbortSignal.timeout(3000),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };

  it("answers an unexpected error by its code alone", async () => {
    const cookie = await newAccount();

    // An id that no import can be searched by.
    const { status, body } = await answer("/import/clean/not-an-id", {
      method: "DELETE",
      headers: { cookie },
    });

    assert.deepEqual(
      { status, body },
      { status: 500, body: { code: "UNKNOWN" } },
    );
  });

  it("answers a missing version by its code", async () => {
    await newAccount();

    const { status, body } = await answer("/track/unknown?token=public");

    assert.deepEqual(
      { status, body },
      { status: 404, body: { code: "NOT_FOUND" } },
    );
  });

  it("answers an address it does not serve by its code", async () => {
    const { status, body } = await answer("/nowhere");

    assert.deepEqual(
      { status, body },
      { status: 404, body: { code: "NOT_FOUND" } },
    );
  });

  it("answers a request refused to a visitor by its code alone", async () => {
    const { status, body } = await answer("/imports");

    assert.deepEqual(
      { status, body },
      { status: 401, body: { code: "NOT_LOGGED" } },
    );
  });

  it("answers even when its preferences cannot be read", async () => {
    const { status } = await answer("/oauth/spotify/callback?code=c&state=s");

    assert.equal(status, 500);
  });
});
