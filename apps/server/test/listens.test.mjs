import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// A listen of this version, played at this time, as an importer gives it.
const listenOf = (id, playedAt, artistIds = ["singer", "rapper"]) => ({
  track: { id, name: id, albumId: "album", artistIds, durationMs: 180_000 },
  playedAt: new Date(playedAt),
});

describe("the listens an import stores", { skip: withoutDatabase }, () => {
  const {
    InfosModel,
    TrackModel,
    Types,
    UserModel,
    forgetListensListedInAccounts,
    getSongs,
    newImportMemory,
    removeListens,
    storeListens,
  } = queries ?? {};

  // Each test on an account of its own, which no other test fills.
  const newAccount = async () => {
    const account = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default" },
    });
    return account._id.toString();
  };

  // The times of the listens the history of the account shows.
  const historyOf = async (account) =>
    (await getSongs(account, 0, 20)).map(({ played_at }) =>
      played_at.toISOString(),
    );

  const storedListensOf = async (account) =>
    (await InfosModel.find({ owner: account }).sort({ played_at: 1 })).map(
      ({ id, played_at }) => ({ id, playedAt: played_at.toISOString() }),
    );

  before(async () => {
    await TrackModel.insertMany(
      [{ id: "song" }, { id: "remaster", mergedInto: "song" }].map(
        (version) => ({
          name: version.id,
          album: "album",
          artists: ["singer", "rapper"],
          duration_ms: 180_000,
          ...version,
        }),
      ),
    );
  });

  it("are stored with what they take of their song, for their account", async () => {
    const account = await newAccount();

    await storeListens(account, [
      listenOf("song", "2026-03-01T12:00:00Z"),
      listenOf("other-song", "2026-03-01T12:03:00Z", ["another-singer"]),
    ]);

    const stored = await InfosModel.find(
      { owner: account },
      { owner: 0, __v: 0 },
    )
      .sort({ played_at: 1 })
      .lean();
    assert.deepEqual(
      stored.map(({ _id, ...listen }) => listen),
      [
        {
          id: "song",
          played_at: new Date("2026-03-01T12:00:00Z"),
          primaryArtistId: "singer",
          albumId: "album",
          artistIds: ["singer", "rapper"],
          durationMs: 180_000,
        },
        {
          id: "other-song",
          played_at: new Date("2026-03-01T12:03:00Z"),
          primaryArtistId: "another-singer",
          albumId: "album",
          artistIds: ["another-singer"],
          durationMs: 180_000,
        },
      ],
    );
  });

  it("are not listed in their account, which forgets those listed before", async () => {
    const account = await newAccount();
    const _id = new Types.ObjectId(account);
    await UserModel.collection.updateOne(
      { _id },
      { $set: { tracks: [new Types.ObjectId()] } },
    );

    await forgetListensListedInAccounts();
    await storeListens(account, [listenOf("song", "2026-03-01T12:00:00Z")]);

    assert.equal(
      (await UserModel.collection.findOne({ _id })).tracks,
      undefined,
    );
  });

  it("count a version merged into another song under its primary version, on the album listened", async () => {
    const account = await newAccount();
    const listen = listenOf("remaster", "2026-03-01T12:00:00Z");

    await storeListens(account, [
      { ...listen, track: { ...listen.track, albumId: "remasters" } },
    ]);

    const stored = await InfosModel.find({ owner: account }).lean();
    assert.deepEqual(
      stored.map(({ id, albumId }) => ({ id, albumId })),
      [{ id: "song", albumId: "remasters" }],
    );
  });

  it("leave out one less than a minute from a stored listen of the same song", async () => {
    const account = await newAccount();
    await storeListens(account, [listenOf("song", "2026-03-01T12:00:00Z")]);

    await storeListens(account, [listenOf("remaster", "2026-03-01T12:00:59Z")]);

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:00:00.000Z" },
    ]);
  });

  it("keep one a minute from a stored listen of the same song", async () => {
    const account = await newAccount();
    await storeListens(account, [listenOf("song", "2026-03-01T12:00:00Z")]);

    await storeListens(account, [listenOf("song", "2026-03-01T12:01:00Z")]);

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:00:00.000Z" },
      { id: "song", playedAt: "2026-03-01T12:01:00.000Z" },
    ]);
  });

  it("leave out one less than 15 minutes before a stored listen of the same song", async () => {
    const account = await newAccount();
    await storeListens(account, [listenOf("song", "2026-03-01T12:14:59Z")]);

    await storeListens(account, [listenOf("remaster", "2026-03-01T12:00:00Z")]);

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:14:59.000Z" },
    ]);
  });

  it("keep one 15 minutes before a stored listen of the same song", async () => {
    const account = await newAccount();
    await storeListens(account, [listenOf("song", "2026-03-01T12:15:00Z")]);

    await storeListens(account, [listenOf("song", "2026-03-01T12:00:00Z")]);

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:00:00.000Z" },
      { id: "song", playedAt: "2026-03-01T12:15:00.000Z" },
    ]);
  });

  it("leave out the closest of 2 plays a stored listen of the same song follows", async () => {
    const account = await newAccount();
    await storeListens(account, [listenOf("song", "2026-03-01T12:05:00Z")]);

    await storeListens(account, [
      listenOf("song", "2026-03-01T12:00:00Z"),
      listenOf("song", "2026-03-01T12:04:50Z"),
    ]);

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:00:00.000Z" },
      { id: "song", playedAt: "2026-03-01T12:05:00.000Z" },
    ]);
  });

  it("leave out one play for a stored listen, whatever batch of the import it falls in", async () => {
    const account = await newAccount();
    await storeListens(account, [listenOf("song", "2026-03-01T12:02:00Z")]);
    const memory = newImportMemory();

    await storeListens(
      account,
      [listenOf("song", "2026-03-01T12:00:00Z")],
      memory,
    );
    await storeListens(
      account,
      [listenOf("song", "2026-03-01T12:01:30Z")],
      memory,
    );

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:01:30.000Z" },
      { id: "song", playedAt: "2026-03-01T12:02:00.000Z" },
    ]);
  });

  it("keep a play earlier than one of the same song the import stored before", async () => {
    const account = await newAccount();
    const memory = newImportMemory();

    await storeListens(
      account,
      [listenOf("song", "2026-03-01T12:05:00Z")],
      memory,
    );
    await storeListens(
      account,
      [listenOf("remaster", "2026-03-01T12:00:00Z")],
      memory,
    );

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:00:00.000Z" },
      { id: "song", playedAt: "2026-03-01T12:05:00.000Z" },
    ]);
  });

  it("leave out a play listed twice across 2 batches of the import", async () => {
    const account = await newAccount();
    const memory = newImportMemory();

    await storeListens(
      account,
      [listenOf("song", "2026-03-01T12:00:00Z")],
      memory,
    );
    await storeListens(
      account,
      [listenOf("song", "2026-03-01T12:00:10Z")],
      memory,
    );

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:00:00.000Z" },
    ]);
  });

  it("leave out a play listed twice that a stored listen already counts", async () => {
    const account = await newAccount();
    await storeListens(account, [listenOf("song", "2026-03-01T12:00:05Z")]);

    await storeListens(account, [
      listenOf("song", "2026-03-01T12:00:00Z"),
      listenOf("song", "2026-03-01T12:00:10Z"),
    ]);

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:00:05.000Z" },
    ]);
  });

  it("leave out one that a listen of the same song the account removed counts", async () => {
    const account = await newAccount();
    await storeListens(account, [listenOf("song", "2026-03-01T12:02:00Z")]);
    const [removed] = await InfosModel.find({ owner: account });
    await removeListens(account, [removed._id.toString()]);

    await storeListens(account, [listenOf("remaster", "2026-03-01T12:00:00Z")]);

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:02:00.000Z" },
    ]);
    assert.deepEqual((await InfosModel.findById(removed._id)).blacklistedBy, [
      "listen",
    ]);
  });

  it("count nowhere when their main artist is one the account blacklisted", async () => {
    const account = await newAccount();
    await UserModel.findByIdAndUpdate(account, {
      "settings.blacklistedArtists": ["singer"],
    });

    await storeListens(account, [
      listenOf("song", "2026-03-01T12:00:00Z"),
      listenOf("song", "2026-03-01T13:00:00Z", ["rapper", "singer"]),
    ]);

    assert.deepEqual(await historyOf(account), ["2026-03-01T13:00:00.000Z"]);
  });

  it("leave out one less than a minute from a listen of the same song stored with it", async () => {
    const account = await newAccount();

    await storeListens(account, [
      listenOf("song", "2026-03-01T12:00:00Z"),
      listenOf("remaster", "2026-03-01T12:00:59Z"),
    ]);

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:00:00.000Z" },
    ]);
  });

  it("keep one a minute from a listen of the same song stored with it", async () => {
    const account = await newAccount();

    await storeListens(account, [
      listenOf("song", "2026-03-01T12:00:00Z"),
      listenOf("song", "2026-03-01T12:01:00Z"),
    ]);

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:00:00.000Z" },
      { id: "song", playedAt: "2026-03-01T12:01:00.000Z" },
    ]);
  });

  it("leave out the listens of a song that credits no artist", async () => {
    const account = await newAccount();

    await storeListens(account, [
      listenOf("song", "2026-03-01T12:00:00Z"),
      listenOf("nobody-s-song", "2026-03-01T12:03:00Z", []),
    ]);

    assert.deepEqual(await storedListensOf(account), [
      { id: "song", playedAt: "2026-03-01T12:00:00.000Z" },
    ]);
  });

  it("date the first listen of the account back to the earliest of them", async () => {
    const account = await newAccount();
    const firstListenedAt = async () =>
      (await UserModel.findById(account)).firstListenedAt?.toISOString();

    await storeListens(account, [
      listenOf("song", "2026-03-02T12:00:00Z"),
      listenOf("other-song", "2026-03-01T12:00:00Z"),
    ]);
    assert.equal(await firstListenedAt(), "2026-03-01T12:00:00.000Z");

    await storeListens(account, [listenOf("song", "2026-03-05T12:00:00Z")]);
    assert.equal(await firstListenedAt(), "2026-03-01T12:00:00.000Z");

    await storeListens(account, [listenOf("song", "2026-02-01T12:00:00Z")]);
    assert.equal(await firstListenedAt(), "2026-02-01T12:00:00.000Z");
  });
});
