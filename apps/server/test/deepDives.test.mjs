import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { findDives, listeningOf } = await importBuilt(
  "./test/stretches.entry.ts",
);

// Days as offsets from Monday 1 January 2024
const day = (offset) =>
  new Date(Date.UTC(2024, 0, 1 + offset)).toISOString().slice(0, 10);
const on = (offset, plays) => ({ day: day(offset), plays });
// A Monday, past the first half-year of all the listening
const H = 203;
// One entry per week from H, all plays on the Monday
const weekly = (counts) =>
  counts.flatMap((plays, i) => (plays > 0 ? [on(H + 7 * i, plays)] : []));
const quiet = (n) => Array(n).fill(0);
// All the listening: perWeek plays every Monday from day `from` to today
const listening = (today, perWeek = 100, from = 0) =>
  Array.from({ length: Math.floor((today - from) / 7) + 1 }, (_, w) =>
    on(from + 7 * w, perWeek),
  );
const SUNDAY = 0;
const dives = (counts, all, today = H + 400) =>
  findDives(
    weekly(counts),
    listeningOf(all ?? listening(today), day(today)),
    day(today),
    SUNDAY,
  ).dives;

describe("the deep dives of an artist", () => {
  it("are found at 15 plays a week for 4 weeks, 15% of the listening", () => {
    assert.deepEqual(dives([15, 15, 15, 15]), [
      { kind: "first", start: day(H), weeks: 4, plays: 60, ongoing: false },
    ]);
  });

  it("need a share of 4% of the listening", () => {
    // 30 a week is 6% of 500 a week, but 3% of 1000
    assert.equal(dives(Array(6).fill(30), listening(H + 400, 500)).length, 1);
    assert.deepEqual(dives(Array(6).fill(30), listening(H + 400, 1000)), []);
  });

  it("need more plays from those who listen more", () => {
    assert.equal(dives([5, 5, 5], listening(H + 400, 25)).length, 1);
    assert.deepEqual(dives([5, 5, 5], listening(H + 400, 1000)), []);
  });

  it("need 17 plays at 100 plays a week", () => {
    assert.deepEqual(dives([8, 8]), []);
    assert.equal(dives([9, 9]).length, 1);
  });

  it("end once the artist's plays are usual", () => {
    const steady = dives(Array(80).fill(20));
    assert.equal(steady.length, 1);
    assert.ok(steady[0].weeks < 40);
  });

  it("go on through up to 4 quiet weeks", () => {
    assert.equal(dives([20, 20, 20, ...quiet(4), 20, 20, 20]).length, 1);
  });

  it("come back after half a year without one, and are played again sooner", () => {
    assert.deepEqual(
      dives([20, 20, 20, ...quiet(26), 20, 20, 20]).map((dive) => dive.kind),
      ["first", "comeback"],
    );
    assert.deepEqual(
      dives([20, 20, 20, ...quiet(10), 20, 20, 20]).map((dive) => dive.kind),
      ["first", "again"],
    );
  });

  it("wait for the first half-year of all the listening, when nothing is usual yet", () => {
    assert.deepEqual(dives([15, 15, 15, 15], listening(H + 400, 100, H)), []);
    assert.equal(
      dives([...quiet(26), 15, 15, 15, 15], listening(H + 400, 100, H)).length,
      1,
    );
  });

  it("are still going on when their last busy week is recent", () => {
    const today = H + 7 * 4;
    assert.equal(dives([15, 15, 15, 15], undefined, today)[0].ongoing, true);
  });
});

describe("the weeks of an artist", () => {
  it("start on the first day of the week of the first play, up to today", () => {
    // Wednesday 3 January, Monday 15 January and Friday 19 January, today
    // Saturday 20 January
    const weeks = findDives(
      [on(2, 1), on(14, 2), on(18, 3)],
      listeningOf(listening(19), day(19)),
      day(19),
      SUNDAY,
    );
    assert.equal(weeks.firstWeek, "2023-12-31");
    assert.deepEqual(weeks.weeks, [1, 0, 5]);
  });

  it("are none without a play", () => {
    assert.equal(
      findDives([], listeningOf(listening(20), day(20)), day(20), SUNDAY),
      null,
    );
  });
});
