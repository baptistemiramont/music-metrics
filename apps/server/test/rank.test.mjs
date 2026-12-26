import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// The window of the rank, by the ids of the songs in it.
const windowOf = ({ index, windowStart, results }) => ({
  index,
  windowStart,
  ids: results.map(({ id }) => id),
});

describe(
  "the rank of a song among the songs of the account",
  { skip: withoutDatabase },
  () => {
    const { InfosModel, Types, getRankOf, ItemType } = queries ?? {};

    // An account that listened to each song as many times as it says.
    async function accountListening(counts) {
      const account = { _id: new Types.ObjectId() };
      await InfosModel.insertMany(
        Object.entries(counts).flatMap(([id, count]) =>
          Array.from({ length: count }, (_, k) => ({
            owner: account._id,
            id,
            albumId: "album",
            primaryArtistId: "artist",
            artistIds: ["artist"],
            durationMs: 180_000,
            played_at: new Date(Date.UTC(2026, 5, 1 + k, 12)),
          })),
        ),
      );
      return account;
    }

    // 5 songs, ranked from the most listened to the least.
    const fiveSongs = { first: 5, second: 4, third: 3, fourth: 2, fifth: 1 };

    it("comes with the two below for the first one", async () => {
      const account = await accountListening(fiveSongs);

      const rank = await getRankOf(ItemType.track, account, "first");

      assert.deepEqual(windowOf(rank), {
        index: 0,
        windowStart: 0,
        ids: ["first", "second", "third"],
      });
    });

    it("comes between the one above and the one below", async () => {
      const account = await accountListening(fiveSongs);

      const rank = await getRankOf(ItemType.track, account, "third");

      assert.deepEqual(windowOf(rank), {
        index: 2,
        windowStart: 1,
        ids: ["second", "third", "fourth"],
      });
    });

    it("comes with the two above for the last one", async () => {
      const account = await accountListening(fiveSongs);

      const rank = await getRankOf(ItemType.track, account, "fifth");

      assert.deepEqual(windowOf(rank), {
        index: 4,
        windowStart: 2,
        ids: ["third", "fourth", "fifth"],
      });
    });

    it("comes with the one above for the second of two", async () => {
      const account = await accountListening({ first: 2, second: 1 });

      const rank = await getRankOf(ItemType.track, account, "second");

      assert.deepEqual(windowOf(rank), {
        index: 1,
        windowStart: 0,
        ids: ["first", "second"],
      });
    });

    it("comes alone for the only song", async () => {
      const account = await accountListening({ only: 1 });

      const rank = await getRankOf(ItemType.track, account, "only");

      assert.deepEqual(windowOf(rank), {
        index: 0,
        windowStart: 0,
        ids: ["only"],
      });
    });

    it("is nowhere for an account without a listen", async () => {
      const account = await accountListening({});

      const rank = await getRankOf(ItemType.track, account, "first");

      assert.deepEqual(rank, { index: -1, windowStart: 0, results: [] });
    });
  },
);
