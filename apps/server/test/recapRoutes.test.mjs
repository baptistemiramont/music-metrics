import assert from "node:assert/strict";
import { describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { recapYearOf } from "../src/tools/recapYear.ts";
import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

describe("the recap routes", { skip: withoutDatabase }, () => {
  const { Types, UserModel, createPrivateData, getPrivateData } = queries ?? {};

  // An account in Paris, listening since 2024 unless told otherwise, that
  // shares its statistics by a public link, and its cookie once logged in.
  const newAccount = async (
    firstListenedAt = new Date("2024-03-01T12:00:00Z"),
  ) => {
    await createPrivateData();
    const { jwtPrivateKey } = await getPrivateData();
    const user = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      publicToken: "public",
      firstListenedAt,
      settings: { dateFormat: "default", timezone: "Europe/Paris" },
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

  // The recap year under way, never open.
  const yearUnderWay = () => recapYearOf(new Date(), "Europe/Paris");

  it("names the recap year at the end of which the first recap opens, when none is open yet", async () => {
    const cookie = await newAccount(null);

    const { status, body } = await answer("/spotify/recap", {
      headers: { cookie },
    });

    assert.deepEqual(
      { status, body },
      {
        status: 200,
        body: { years: [], underWay: yearUnderWay(), recap: null },
      },
    );
  });

  it("refuses the recap of the recap year under way", async () => {
    const cookie = await newAccount();

    const { status, body } = await answer(
      `/spotify/recap?year=${yearUnderWay()}`,
      { headers: { cookie } },
    );

    assert.deepEqual(
      { status, body },
      { status: 404, body: { code: "RECAP_NOT_OPEN" } },
    );
  });

  it("refuses to generate a recap again by a public link", async () => {
    await newAccount();

    const { status } = await answer(
      `/spotify/recap/${yearUnderWay() - 1}/generate?token=public`,
      { method: "POST" },
    );

    assert.equal(status, 401);
  });
});
