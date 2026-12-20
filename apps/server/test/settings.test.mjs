import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

describe("the settings of an account", { skip: withoutDatabase }, () => {
  const { UserModel, Types, createPrivateData, getPrivateData } = queries ?? {};

  before(() => createPrivateData());

  // The cookie of a new account, or of one made before there was a choice of
  // the first day of the week, stored without it
  async function signedUp({ beforeTheChoice = false } = {}) {
    const { jwtPrivateKey } = await getPrivateData();
    const user = await UserModel.create({
      username: "weekly",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default" },
    });
    if (beforeTheChoice) {
      await UserModel.collection.updateOne(
        { _id: user._id },
        { $unset: { "settings.firstDayOfWeek": "" } },
      );
    }
    return `token=${jwt.sign({ userId: user._id.toString() }, jwtPrivateKey)}`;
  }

  const firstDayOfWeek = async (cookie) => {
    const response = await fetch(`${url}/me`, {
      headers: { cookie },
      signal: AbortSignal.timeout(3000),
    });
    return (await response.json()).user.settings.firstDayOfWeek;
  };

  const choose = (cookie, day) =>
    fetch(`${url}/settings`, {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ firstDayOfWeek: day }),
      signal: AbortSignal.timeout(3000),
    });

  it("start the weeks on Monday until the account chooses Sunday", async () => {
    const cookie = await signedUp();
    assert.equal(await firstDayOfWeek(cookie), "monday");

    assert.equal((await choose(cookie, "sunday")).status, 200);

    assert.equal(await firstDayOfWeek(cookie), "sunday");
  });

  it("start the weeks on Monday for an account made before there was a choice", async () => {
    const cookie = await signedUp({ beforeTheChoice: true });

    assert.equal(await firstDayOfWeek(cookie), "monday");
  });

  it("turn down a first day of the week other than Monday or Sunday", async () => {
    const cookie = await signedUp();

    assert.equal((await choose(cookie, "saturday")).status, 400);
    assert.equal(await firstDayOfWeek(cookie), "monday");
  });
});
