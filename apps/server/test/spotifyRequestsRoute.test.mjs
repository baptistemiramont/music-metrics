import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe(
  "the requests sent Spotify, as the admins see them",
  { skip: withoutDatabase },
  () => {
    const {
      GlobalPreferencesModel,
      Types,
      UserModel,
      createPrivateData,
      getBudgetUsage,
      getPrivateData,
      recordSpotifyRequest,
    } = queries ?? {};
    before(() => createPrivateData());
    const now = Date.now();
    const ago = (ms) => new Date(now - ms);

    // A request sent that long ago, for this work, and how it ended
    const sent = (source, sentAt, outcome = "answered", more = {}) =>
      recordSpotifyRequest({
        source,
        outcome,
        sentAt,
        endpoint: "/tracks",
        ...more,
      });

    const account = async (admin) => {
      const { jwtPrivateKey } = await getPrivateData();
      const user = await UserModel.create({
        username: admin ? "admin" : "listener",
        spotifyId: new Types.ObjectId().toString(),
        admin,
        settings: { dateFormat: "default" },
      });
      return `token=${jwt.sign({ userId: user._id.toString() }, jwtPrivateKey)}`;
    };

    const ask = async (cookie, path, body) => {
      const response = await fetch(`${url}${path}`, {
        method: body ? "POST" : "GET",
        headers: {
          cookie,
          ...(body ? { "content-type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(3000),
      });
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) : null };
    };

    it("are refused to an account that is not admin", async () => {
      const listener = await account(false);

      const { status } = await ask(listener, "/global/spotify-requests");

      assert.equal(status, 403);
    });

    it("count by source over the last hour, 24 hours and 7 days", async () => {
      const admin = await account(true);
      await sent("imports", ago(10 * MINUTE));
      await sent("imports", ago(12 * MINUTE));
      await sent("listens", ago(2 * HOUR));
      await sent("isrc", ago(3 * DAY));
      await sent("other", ago(8 * DAY));

      const { status, body } = await ask(admin, "/global/spotify-requests");

      assert.equal(status, 200);
      assert.deepEqual(body.sources, {
        listens: { hour: 0, day: 1, week: 1 },
        imports: { hour: 2, day: 2, week: 2 },
        isrc: { hour: 0, day: 0, week: 1 },
        tracklists: { hour: 0, day: 0, week: 0 },
        logins: { hour: 0, day: 0, week: 0 },
        other: { hour: 0, day: 0, week: 0 },
      });
      assert.deepEqual(body.total, { hour: 2, day: 3, week: 4 });
    });

    it("list the limits reached over 7 days, the latest first, rate limits close together as one", async () => {
      const admin = await account(true);
      const lifted = new Date(now + 2 * HOUR);
      await sent("imports", ago(30 * MINUTE), "rateLimited", {
        retryAfterMs: 2000,
      });
      await sent("imports", ago(28 * MINUTE), "rateLimited", {
        retryAfterMs: 1000,
      });
      await sent("imports", ago(26 * MINUTE), "rateLimited", {
        retryAfterMs: 3000,
      });
      // 16 minutes later, another one
      await sent("imports", ago(10 * MINUTE), "rateLimited", {
        retryAfterMs: 1000,
      });
      await sent("listens", ago(HOUR), "quota", {
        endpoint: "/me/player/recently-played",
        retryAfterMs: 3 * HOUR,
        until: lifted,
      });
      await sent("imports", ago(8 * DAY), "rateLimited", {
        retryAfterMs: 1000,
      });

      const { body } = await ask(admin, "/global/spotify-requests");

      assert.deepEqual(
        body.limits.map(({ kind, source, endpoint, count, at, lastAt }) => ({
          kind,
          source,
          endpoint,
          count,
          at,
          lastAt,
        })),
        [
          {
            kind: "rateLimited",
            source: "imports",
            endpoint: "/tracks",
            count: 1,
            at: ago(10 * MINUTE).toISOString(),
            lastAt: ago(10 * MINUTE).toISOString(),
          },
          {
            kind: "rateLimited",
            source: "imports",
            endpoint: "/tracks",
            count: 3,
            at: ago(30 * MINUTE).toISOString(),
            lastAt: ago(26 * MINUTE).toISOString(),
          },
          {
            kind: "quota",
            source: "listens",
            endpoint: "/me/player/recently-played",
            count: 1,
            at: ago(HOUR).toISOString(),
            lastAt: ago(HOUR).toISOString(),
          },
        ],
      );
      assert.equal(body.limits[1].retryAfterMs, 3000);
      assert.equal(body.limits[2].until, lifted.toISOString());
    });

    it("show the budget of the last 24 hours, 4500 unless an admin sets another", async () => {
      const admin = await account(true);

      const { body } = await ask(admin, "/global/spotify-requests");

      // The 3 requests of the counts, and the 5 limits of the last 24 hours
      assert.deepEqual(body.budget, { budget: 4500, used: 8, freedAt: null });
    });

    it("take a budget of 500 requests at least, from an admin", async () => {
      // As the migrations create them
      await GlobalPreferencesModel.create({});
      const admin = await account(true);
      const listener = await account(false);

      const refused = await ask(admin, "/global/preferences", {
        requestBudget: 499,
      });
      const notAdmin = await ask(listener, "/global/preferences", {
        requestBudget: 1000,
      });
      const taken = await ask(admin, "/global/preferences", {
        requestBudget: 500,
      });
      const { body } = await ask(admin, "/global/spotify-requests");

      assert.equal(refused.status, 400);
      assert.equal(notAdmin.status, 403);
      assert.equal(taken.status, 200);
      assert.equal(body.budget.budget, 500);
    });

    it("say when the budget used up has room again, once requests leave the 24 hours", async () => {
      const admin = await account(true);
      const early = ago(23 * HOUR);
      for (let i = 0; i < 500; i += 1) {
        await sent("imports", early);
      }

      const { body } = await ask(admin, "/global/spotify-requests");

      // 250 requests free again once those of 23 hours ago leave the window
      const minuteOfEarly = Math.floor(early.getTime() / MINUTE) * MINUTE;
      assert.equal(body.budget.used, 508);
      assert.equal(
        body.budget.freedAt,
        new Date(minuteOfEarly + DAY + MINUTE).toISOString(),
      );
    });

    it("count a request in the 24 hours until its minute is over 24 hours ago", async () => {
      // 30 seconds into a minute 5 days ago, a time no other request of
      // these tests is near
      const at = Math.floor((now - 5 * DAY) / MINUTE) * MINUTE + 30 * 1000;
      // 23 hours, 59 minutes and 50 seconds before
      await sent("imports", new Date(at - DAY + 10 * 1000));

      const { used } = await getBudgetUsage(new Date(at));

      assert.equal(used, 1);
    });
  },
);
