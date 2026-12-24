import assert from "node:assert/strict";
import { createPublicKey } from "node:crypto";
import { after, before, beforeEach, describe, it } from "node:test";
import { setTimeout } from "node:timers/promises";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { newDevice } from "./pushService.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

describe("the notifications", { skip: withoutDatabase }, () => {
  const {
    ArtistModel,
    InfosModel,
    Types,
    UserModel,
    createImporterState,
    createPrivateData,
    deleteUser,
    getPrivateData,
    notifyAccessRefused,
    notifyImportEnded,
    rearmAccessRefused,
    resumeImportsAtStart,
    sendDueNotifications,
  } = queries ?? {};
  const { fetch } = globalThis;
  let jwtPrivateKey;
  // The devices the push service knows, by their endpoint, and what each
  // received
  let devices;
  // The status the push service answers instead, by endpoint
  let failing;

  // As a push service checks it: signed for it by the key given to the devices
  const assertSigned = async (headers, audience) => {
    const [, token, key] = headers
      .get("authorization")
      .match(/^vapid t=([^,]+), ?k=(.+)$/);
    assert.equal(key, (await getPrivateData()).vapidKeys.publicKey);
    const point = Buffer.from(key, "base64url");
    const publicKey = createPublicKey({
      format: "jwk",
      key: {
        kty: "EC",
        crv: "P-256",
        x: point.subarray(1, 33).toString("base64url"),
        y: point.subarray(33).toString("base64url"),
      },
    });
    const { sub } = jwt.verify(token, publicKey, {
      algorithms: ["ES256"],
      audience,
    });
    assert.match(sub, /^https:/);
  };

  before(async () => {
    globalThis.fetch = async (input, init) => {
      const address = String(input);
      if (address.startsWith(url)) {
        return fetch(input, init);
      }
      const device = devices.get(address);
      assert.ok(device, `${address} is not the push service`);
      if (failing.has(address)) {
        return new Response("", { status: failing.get(address) });
      }
      await assertSigned(new Headers(init.headers), new URL(address).origin);
      device.received.push(device.read(init.body));
      return new Response("", { status: 201 });
    };
    await createPrivateData();
    ({ jwtPrivateKey } = await getPrivateData());
    await ArtistModel.create({ id: "radiohead", name: "Radiohead" });
    await ArtistModel.create({ id: "bjork", name: "Björk" });
  });

  after(() => {
    globalThis.fetch = fetch;
  });

  beforeEach(async () => {
    devices = new Map();
    failing = new Map();
    await UserModel.deleteMany({});
    await InfosModel.deleteMany({});
  });

  const newAccount = (settings = {}) =>
    UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      firstListenedAt: new Date("2025-06-01T12:00:00Z"),
      settings: {
        dateFormat: "default",
        timezone: "Europe/Paris",
        ...settings,
      },
    });

  const cookieOf = (user) =>
    `token=${jwt.sign({ userId: user._id.toString() }, jwtPrivateKey)}`;

  const post = async (user, path, body) => {
    const response = await fetch(`${url}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(user && { cookie: cookieOf(user) }),
      },
      body: JSON.stringify(body),
    });
    await response.text();
    return response.status;
  };

  // Turns the notifications on in a device, as the client does
  const turnOn = async (user, name = "phone", language = "en") => {
    const { subscription, read } = newDevice(name, language);
    const received = [];
    devices.set(subscription.endpoint, { read, received });
    assert.equal(await post(user, "/notifications/devices", subscription), 204);
    return { received, subscription };
  };

  const listen = (user, playedAt, artistIds = ["radiohead"]) =>
    InfosModel.create({
      owner: user._id,
      id: "song",
      albumId: "album",
      primaryArtistId: artistIds[0],
      artistIds,
      durationMs: 40 * 60 * 1000,
      played_at: new Date(playedAt),
    });

  const reload = (user) => UserModel.findById(user._id);

  // 21 December 2026 is a Monday, and Paris an hour ahead of UTC
  const monday10 = new Date("2026-12-21T09:00:00Z");

  describe("of the finished week", () => {
    it("tell its listens and its artist listened to the most, once", async () => {
      const user = await newAccount();
      const phone = await turnOn(user);
      // The first and the last minute of the week in Paris, and a listen in it
      await listen(user, "2026-12-13T23:00:00Z", ["bjork"]);
      await listen(user, "2026-12-16T12:00:00Z");
      await listen(user, "2026-12-20T22:59:00Z", ["radiohead", "bjork"]);
      // Just before it, and just after
      await listen(user, "2026-12-13T22:59:00Z", ["bjork"]);
      await listen(user, "2026-12-20T23:00:00Z", ["bjork"]);
      await listen(user, "2026-12-15T12:00:00Z");

      await sendDueNotifications(new Date("2026-12-21T08:59:00Z"));
      assert.deepEqual(phone.received, []);

      await sendDueNotifications(monday10);
      await sendDueNotifications(new Date("2026-12-21T09:05:00Z"));
      await sendDueNotifications(new Date("2026-12-22T09:00:00Z"));

      assert.deepEqual(phone.received, [
        {
          title: "Your week in music",
          body: "4 listens, 2 h 40 min. Most listened to: Radiohead",
          url: "/?gtype=custom&gstart=2026-12-13T23%3A00%3A00.000Z&gend=2026-12-20T23%3A00%3A00.000Z",
        },
      ]);
    });

    it("come later the same day after a server that was stopped", async () => {
      const user = await newAccount();
      const phone = await turnOn(user);
      await listen(user, "2026-12-16T12:00:00Z");

      await sendDueNotifications(new Date("2026-12-21T20:00:00Z"));

      assert.equal(phone.received.length, 1);
    });

    it("come on Sunday to an account whose weeks start on it", async () => {
      const user = await newAccount({ firstDayOfWeek: "sunday" });
      const phone = await turnOn(user);
      await listen(user, "2026-12-16T12:00:00Z");

      await sendDueNotifications(monday10);
      assert.equal(phone.received.length, 0);

      await sendDueNotifications(new Date("2026-12-20T09:00:00Z"));
      assert.equal(phone.received.length, 1);
    });

    it("say nothing of a week without a listen", async () => {
      const phone = await turnOn(await newAccount());

      await sendDueNotifications(monday10);

      assert.deepEqual(phone.received, []);
    });

    it("wait for the next week on a device turned on after them", async () => {
      const user = await newAccount();
      await listen(user, "2026-12-16T12:00:00Z");
      await sendDueNotifications(monday10);
      const phone = await turnOn(user);

      await sendDueNotifications(new Date("2026-12-21T15:00:00Z"));

      assert.deepEqual(phone.received, []);
    });

    it("are written in the language of the account, or of each device", async () => {
      const user = await newAccount();
      const phone = await turnOn(user, "phone", "fr");
      const laptop = await turnOn(user, "laptop", "en");
      await listen(user, "2026-12-16T12:00:00Z");
      await sendDueNotifications(monday10);

      assert.equal(phone.received[0].title, "Ta semaine en musique");
      assert.equal(
        phone.received[0].body,
        "1 écoute, 40 min. Artiste le plus écouté : Radiohead",
      );
      assert.equal(laptop.received[0].title, "Your week in music");

      await post(user, "/settings", { language: "fr" });
      await notifyImportEnded(await reload(user), "success");
      assert.equal(laptop.received[1].title, "Import terminé");
    });
  });

  describe("of a recap", () => {
    const opening = new Date("2026-12-01T09:00:00Z");

    it("tell it opened, on 1 December, once", async () => {
      const user = await newAccount();
      const phone = await turnOn(user);
      await listen(user, "2026-03-10T12:00:00Z");

      await sendDueNotifications(opening);
      await sendDueNotifications(new Date("2026-12-01T10:00:00Z"));

      assert.deepEqual(phone.received, [
        {
          title: "Your 2026 recap is here",
          body: "A year of listening, ready to read",
          url: "/recap",
        },
      ]);
    });

    it("say nothing of a year without a listen", async () => {
      const user = await newAccount();
      const phone = await turnOn(user);
      await listen(user, "2025-06-01T12:00:00Z");

      await sendDueNotifications(opening);

      assert.deepEqual(phone.received, []);
    });
  });

  describe("of the service", () => {
    it("tell once that Spotify refuses the account, until it is recorded again", async () => {
      const user = await newAccount();
      const phone = await turnOn(user);

      await notifyAccessRefused(await reload(user));
      await notifyAccessRefused(await reload(user));
      assert.deepEqual(
        phone.received.map(({ title, url: page }) => ({ title, page })),
        [
          {
            title: "Your listens are no longer recorded",
            page: "/settings/account",
          },
        ],
      );

      await rearmAccessRefused(await reload(user));
      await notifyAccessRefused(await reload(user));
      assert.equal(phone.received.length, 2);
    });

    it("tell of a refusal still going on once a device is turned on", async () => {
      const user = await newAccount();
      await notifyAccessRefused(await reload(user));
      const phone = await turnOn(user);

      await notifyAccessRefused(await reload(user));

      assert.equal(phone.received.length, 1);
    });

    it("tell that an import cannot resume after a restart", async () => {
      const user = await newAccount();
      await UserModel.updateOne(
        { _id: user._id },
        { accessToken: "access", refreshToken: "refresh" },
      );
      const phone = await turnOn(user);
      await createImporterState(user._id.toString(), {
        type: "privacy",
        current: 1,
        total: 2,
        metadata: ["/nowhere/lost.json"],
        status: "progress",
      });

      await resumeImportsAtStart();
      for (let i = 0; i < 100 && phone.received.length === 0; i += 1) {
        await setTimeout(20);
      }

      assert.deepEqual(
        phone.received.map(({ title }) => title),
        ["The import failed"],
      );
    });

    it("follow the settings changed while an import ran", async () => {
      const user = await newAccount();
      const phone = await turnOn(user);
      await post(user, "/settings", { mutedNotifications: ["service"] });

      await notifyImportEnded(user, "success");

      assert.deepEqual(phone.received, []);
    });

    it("tell how an import ended", async () => {
      const user = await newAccount();
      const phone = await turnOn(user);

      await notifyImportEnded(user, "success");
      await notifyImportEnded(user, "failure");

      assert.deepEqual(
        phone.received.map(({ title }) => title),
        ["Import done", "The import failed"],
      );
    });
  });

  it("leave out the kinds the account muted", async () => {
    const user = await newAccount();
    const phone = await turnOn(user);
    await listen(user, "2026-12-16T12:00:00Z");
    assert.equal(
      await post(user, "/settings", { mutedNotifications: ["week"] }),
      200,
    );

    await sendDueNotifications(monday10);
    await notifyImportEnded(await reload(user), "success");
    assert.deepEqual(
      phone.received.map(({ title }) => title),
      ["Import done"],
    );

    await post(user, "/settings", { mutedNotifications: [] });
    await sendDueNotifications(new Date("2026-12-28T09:00:00Z"));
    await notifyImportEnded(await reload(user), "failure");
    assert.equal(phone.received.length, 2);
  });

  describe("on the devices of an account", () => {
    it("reach each of them, whatever happens to another", async () => {
      const user = await newAccount();
      const phone = await turnOn(user, "phone");
      const laptop = await turnOn(user, "laptop");
      const tablet = await turnOn(user, "tablet");
      failing.set(phone.subscription.endpoint, 410);
      failing.set(tablet.subscription.endpoint, 500);

      await notifyImportEnded(user, "success");
      assert.equal(laptop.received.length, 1);

      // Forgotten once its push service no longer knows it, unlike after a
      // failure
      failing.clear();
      await notifyImportEnded(user, "success");
      assert.equal(phone.received.length, 0);
      assert.equal(tablet.received.length, 1);
    });

    it("stop on the one turned off, which only its account can", async () => {
      const user = await newAccount();
      const phone = await turnOn(user);
      const { endpoint } = phone.subscription;

      await post(await newAccount(), "/notifications/devices/forget", {
        endpoint,
      });
      await notifyImportEnded(user, "success");
      assert.equal(phone.received.length, 1);

      await post(user, "/notifications/devices/forget", { endpoint });
      await notifyImportEnded(user, "success");
      assert.equal(phone.received.length, 1);
    });

    it("follow the account last logged in on one", async () => {
      const first = await newAccount();
      const second = await newAccount();
      const phone = await turnOn(first);
      await post(second, "/notifications/devices", phone.subscription);

      await notifyImportEnded(first, "success");
      assert.equal(phone.received.length, 0);
      await notifyImportEnded(second, "success");
      assert.equal(phone.received.length, 1);
    });

    it("stop once the account is deleted", async () => {
      const user = await newAccount();
      const phone = await turnOn(user);

      await deleteUser(user._id.toString());
      await notifyImportEnded(user, "success");

      assert.deepEqual(phone.received, []);
    });

    it("are refused to an address that is no push service, a malformed key and a visitor", async () => {
      const user = await newAccount();
      const { subscription } = newDevice("phone");
      const turnOnWith = (changed, by = user) =>
        post(by, "/notifications/devices", { ...subscription, ...changed });

      for (const endpoint of [
        "https://music.example/internal",
        "http://web.push.apple.com/phone",
        "https://web.push.apple.com:8443/phone",
        "https://push.apple.com.music.example/phone",
        "not an address",
      ]) {
        assert.equal(await turnOnWith({ endpoint }), 400, endpoint);
      }
      assert.equal(
        await turnOnWith({ keys: { ...subscription.keys, auth: "short" } }),
        400,
      );
      assert.equal(await turnOnWith({}, null), 401);
    });
  });

  it("are signed with a key that never changes", async () => {
    const headers = { cookie: cookieOf(await newAccount()) };
    const keys = await Promise.all(
      [1, 2, 3].map(async () => {
        const response = await fetch(`${url}/notifications/key`, { headers });
        return (await response.json()).publicKey;
      }),
    );

    assert.equal(Buffer.from(keys[0], "base64url").length, 65);
    assert.deepEqual(keys, [keys[0], keys[0], keys[0]]);
  });
});
