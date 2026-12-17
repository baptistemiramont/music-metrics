import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { findEras, monthRange } from "../src/tools/eras.ts";

// One month per entry from 2024-01: the plays of each artist, and all plays
const eras = (months, minShare = 0.03) =>
  findEras(
    months.map((_, i) => `2024-${String(i + 1).padStart(2, "0")}`),
    months.map((month) => new Map(Object.entries(month.plays))),
    months.map((month) => month.total),
    minShare,
  );
const led = (plays = { a: 20, b: 5 }) => ({ plays, total: 100 });
const quiet = { plays: {}, total: 10 };
const spans = (found) => found.map((era) => [era.from, era.to]);

describe("the eras", () => {
  it("are 3 months or more led by one artist, with their plays and all plays", () => {
    assert.deepEqual(eras([led(), led(), led(), led()]), [
      { key: "a", from: "2024-01", to: "2024-04", plays: 80, total: 400 },
    ]);
  });

  it("need more than 2 months", () => {
    assert.deepEqual(eras([led(), led()]), []);
  });

  it("need a lead of 1.2 times the plays of number two", () => {
    assert.deepEqual(eras([1, 2, 3].map(() => led({ a: 20, b: 17 }))), []);
  });

  it("need a lead of a minimum share of all plays", () => {
    // a has 20% of all plays
    assert.equal(eras([led(), led(), led()], 0.2).length, 1);
    assert.deepEqual(eras([led(), led(), led()], 0.25), []);
  });

  it("judge each month with the months around it", () => {
    // March alone is led by b, 25 against 20, February and April by a
    assert.deepEqual(
      eras([led(), led(), led({ a: 20, b: 25 }), led(), led()]),
      [{ key: "a", from: "2024-01", to: "2024-05", plays: 100, total: 500 }],
    );
  });

  it("leave out the months with fewer than 30 plays", () => {
    const month = (total) => ({ plays: { a: 20, b: 5 }, total });
    assert.deepEqual(eras([month(29), month(29), month(29)]), []);
    assert.equal(eras([month(30), month(30), month(30)]).length, 1);
  });

  it("go on through one month without a leader, not two", () => {
    assert.deepEqual(spans(eras([led(), led(), quiet, led(), led()])), [
      ["2024-01", "2024-05"],
    ]);
    assert.deepEqual(
      spans(eras([led(), led(), led(), quiet, quiet, led(), led(), led()])),
      [
        ["2024-01", "2024-03"],
        ["2024-06", "2024-08"],
      ],
    );
  });

  it("skip a month the artist led by the months around it without a play in it", () => {
    const silent = { plays: { b: 5 }, total: 100 };
    assert.deepEqual(
      spans(eras([led(), led(), silent, silent, led(), led()])),
      [],
    );
  });
});

describe("the months of the listening", () => {
  it("run from the first to the last, across the years", () => {
    assert.deepEqual(monthRange("2023-11", "2024-02"), [
      "2023-11",
      "2023-12",
      "2024-01",
      "2024-02",
    ]);
  });
});
