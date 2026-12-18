import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getRankPlace } from "../src/services/rank.ts";

// The places of the items the server sends around the ranked one.
const places = (rank, count) =>
  Array.from({ length: count }, (_, k) => getRankPlace(rank, k));

describe("the rank of an item among its neighbours", () => {
  it("puts the item between the one above and the one below", () => {
    // The 6th of 20, sent with the 5th and the 7th.
    assert.deepEqual(places({ index: 5, windowStart: 4 }, 3), [
      { rank: 5, before: true, after: false, actual: false },
      { rank: 6, before: false, after: false, actual: true },
      { rank: 7, before: false, after: true, actual: false },
    ]);
  });

  it("puts the first one above the two that follow", () => {
    assert.deepEqual(places({ index: 0, windowStart: 0 }, 3), [
      { rank: 1, before: false, after: false, actual: true },
      { rank: 2, before: false, after: true, actual: false },
      { rank: 3, before: false, after: true, actual: false },
    ]);
  });

  it("puts the last one below the two above it", () => {
    // The 10th of 10, sent with the 8th and the 9th.
    assert.deepEqual(places({ index: 9, windowStart: 7 }, 3), [
      { rank: 8, before: true, after: false, actual: false },
      { rank: 9, before: true, after: false, actual: false },
      { rank: 10, before: false, after: false, actual: true },
    ]);
  });

  it("puts the second of two below the first", () => {
    assert.deepEqual(places({ index: 1, windowStart: 0 }, 2), [
      { rank: 1, before: true, after: false, actual: false },
      { rank: 2, before: false, after: false, actual: true },
    ]);
  });

  it("ranks an item alone first", () => {
    assert.deepEqual(places({ index: 0, windowStart: 0 }, 1), [
      { rank: 1, before: false, after: false, actual: true },
    ]);
  });
});
