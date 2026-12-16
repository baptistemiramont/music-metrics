import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getRankPlace } from "../src/services/rank.ts";

// The places of the items the server sends around the ranked one.
const places = (rank, count) =>
  Array.from({ length: count }, (_, k) => getRankPlace(rank, k, count));

describe("the rank of an item among its neighbours", () => {
  it("puts the item between the one above and the one below", () => {
    // The 6th of 20, sent with the 5th and the 7th.
    assert.deepEqual(places({ index: 5, isMax: false, isMin: false }, 3), [
      { position: 5, before: true, after: false, actual: false },
      { position: 6, before: false, after: false, actual: true },
      { position: 7, before: false, after: true, actual: false },
    ]);
  });

  it("puts the first one above the two that follow", () => {
    assert.deepEqual(places({ index: 0, isMax: true, isMin: false }, 3), [
      { position: 1, before: false, after: false, actual: true },
      { position: 2, before: false, after: true, actual: false },
      { position: 3, before: false, after: true, actual: false },
    ]);
  });

  it("shows the last one one place too high, as it always did (#44)", () => {
    // The 10th of 10, sent with the 9th only: the numbers expect the two
    // above it, so both read one below their rank, and the last one is
    // marked both above and actual.
    assert.deepEqual(places({ index: 9, isMax: false, isMin: true }, 2), [
      { position: 8, before: true, after: false, actual: false },
      { position: 9, before: true, after: false, actual: true },
    ]);
  });

  it("shows an item alone as the actual one, ranked 0 (#44)", () => {
    assert.deepEqual(places({ index: 0, isMax: true, isMin: true }, 1), [
      { position: 0, before: false, after: false, actual: true },
    ]);
  });
});
