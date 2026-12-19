import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { barOf } from "../src/services/topBar.ts";

// An item of a top listened to 23 times for 30 minutes, whose number one was
// listened to 46 times for 2 hours
const MINUTE = 60_000;
const item = {
  count: 23,
  duration_ms: 30 * MINUTE,
  first_count: 46,
  first_duration_ms: 120 * MINUTE,
};

describe("the bar of an item of a top", () => {
  it("is its listens against those of the number one, ranked by listens", () => {
    assert.equal(barOf(item, "number"), 0.5);
  });

  it("is its time against the one of the number one, ranked by time", () => {
    assert.equal(barOf(item, "duration"), 0.25);
  });

  it("is full for the number one", () => {
    const first = { ...item, count: 46, duration_ms: 120 * MINUTE };

    assert.deepEqual(
      [barOf(first, "number"), barOf(first, "duration")],
      [1, 1],
    );
  });

  it("is empty when the number one has no time to compare with", () => {
    const silent = { ...item, duration_ms: 0, first_duration_ms: 0 };

    assert.equal(barOf(silent, "duration"), 0);
  });
});
