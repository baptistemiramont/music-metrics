import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { streakTier } from "../src/services/streak.ts";

describe("the tier of a streak", () => {
  it("is reached on its very day, and holds until the next one", () => {
    const tiers = [1, 6, 7, 29, 30, 99, 100, 364, 365, 999, 1000].map(
      (days) => streakTier(days).tier,
    );

    assert.deepEqual(tiers, [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6]);
  });

  it("tells the days of the one that comes next", () => {
    assert.equal(streakTier(6).next, 7);
    assert.equal(streakTier(7).next, 30);
    assert.equal(streakTier(999).next, 1000);
  });

  it("has none next once the last is reached", () => {
    assert.equal(streakTier(1000).next, null);
    assert.deepEqual(streakTier(2500), { tier: 6, next: null });
  });
});
