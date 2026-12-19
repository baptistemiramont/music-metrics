import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { findHooks, hooksCountedIn } = await importBuilt(
  "./test/stretches.entry.ts",
);

// Days as offsets from Monday 1 January 2024
const day = (offset) =>
  new Date(Date.UTC(2024, 0, 1 + offset)).toISOString().slice(0, 10);
const on = (offset, plays) => ({ day: day(offset), plays });
// A Monday, so that each week below is a week of its own
const H = 203;
// One entry per week from H, all plays on the Monday
const weekly = (counts, from = H) =>
  counts.flatMap((plays, i) => (plays > 0 ? [on(from + 7 * i, plays)] : []));
const quiet = (n) => Array(n).fill(0);
const SUNDAY = 0;
const hooksOf = (days, today = H + 800) => findHooks(days, day(today), SUNDAY);
const hooks = (counts, today) => hooksOf(weekly(counts), today)?.hooks ?? [];

describe("the hooks of a song", () => {
  it("are found at 4 listens a week for 3 weeks, 12 listens", () => {
    assert.deepEqual(hooks([4, 4, 4]), [
      { kind: "first", start: day(H), weeks: 3, plays: 12, ongoing: false },
    ]);
  });

  it("need 12 listens", () => {
    assert.deepEqual(hooks([4, 4, 3]), []);
  });

  it("need about 2 listens a week, with the weeks right before and after", () => {
    // 2 a week: the first and the last week have 4 with their neighbours,
    // the 6 weeks between them 6 and their 12 listens
    assert.deepEqual(hooks([2, 2, 2, 2, 2, 2, 2, 2]), [
      { kind: "first", start: day(H + 7), weeks: 6, plays: 12, ongoing: false },
    ]);
    assert.deepEqual(hooks(Array(16).fill(1)), []);
  });

  it("go on through up to 4 quiet weeks", () => {
    assert.deepEqual(hooks([4, 4, 4, ...quiet(4), 4, 4, 4]), [
      { kind: "first", start: day(H), weeks: 10, plays: 24, ongoing: false },
    ]);
  });

  it("come back after 12 weeks without one, and are played again sooner", () => {
    assert.deepEqual(
      hooks([4, 4, 4, ...quiet(12), 4, 4, 4]).map((hook) => hook.kind),
      ["first", "comeback"],
    );
    assert.deepEqual(
      hooks([4, 4, 4, ...quiet(8), 4, 4, 4]).map((hook) => hook.kind),
      ["first", "again"],
    );
  });

  it("are still going on when their last busy week is recent", () => {
    assert.equal(hooks([4, 4, 4], H + 7 * 4)[0].ongoing, true);
  });
});

describe("a song that hooked", () => {
  it("clicked late when its first hook starts 60 days or more after its first listen", () => {
    assert.equal(
      hooksOf([on(H - 60, 1), ...weekly([4, 4, 4])]).clickedLate,
      true,
    );
    assert.equal(
      hooksOf([on(H - 59, 1), ...weekly([4, 4, 4])]).clickedLate,
      false,
    );
  });

  it("is still there when played in the 90 days from a year after its first hook", () => {
    const hook = weekly([4, 4, 4]);
    assert.equal(hooksOf([...hook, on(H + 365 + 89, 1)]).yearLater, true);
    assert.equal(hooksOf([...hook, on(H + 365 + 90, 1)]).yearLater, false);
  });

  it("cannot tell yet whether it is still there before those 90 days are over", () => {
    assert.equal(hooksOf(weekly([4, 4, 4]), H + 365 + 88).yearLater, null);
  });

  it("is none without a listen", () => {
    assert.equal(hooksOf([]), null);
  });
});

describe("the hooks a period counts", () => {
  // First listened 60 days before a first hook, which comes back 12 quiet
  // weeks after it, then is played again 8 quiet weeks after that
  const song = hooksOf([
    on(H - 60, 1),
    ...weekly([4, 4, 4, ...quiet(12), 4, 4, 4, ...quiet(8), 4, 4, 4]),
  ]);
  const COMEBACK = H + 7 * 15;
  const counted = (from, to) =>
    hooksCountedIn(song, day(from), day(to)).map(
      ({ kind, start, clickedLate, yearLater }) => ({
        kind,
        start,
        clickedLate,
        yearLater,
      }),
    );

  it("are the first and the comebacks, a hook played again counting nowhere", () => {
    assert.deepEqual(
      counted(H, H + 7 * 30).map(({ kind }) => kind),
      ["first", "comeback"],
    );
  });

  it("start in the period, from its first day to its last", () => {
    assert.deepEqual(
      counted(COMEBACK, COMEBACK).map(({ kind }) => kind),
      ["comeback"],
    );
    assert.deepEqual(counted(H + 1, COMEBACK - 1), []);
  });

  it("carry the listens of each week from 4 weeks before them to their last", () => {
    // Played 3 and 2 weeks before its first hook, too little for a hook
    const early = hooksOf([on(H - 21, 1), on(H - 14, 1), ...weekly([4, 4, 4])]);
    assert.deepEqual(
      hooksCountedIn(early, day(H), day(H)).map(({ curve }) => curve),
      [[0, 1, 1, 0, 4, 4, 4]],
    );
    assert.deepEqual(
      hooksCountedIn(song, day(H), day(H + 7 * 30)).map(({ curve }) => curve),
      [
        [0, 0, 0, 0, 4, 4, 4],
        [0, 0, 0, 0, 4, 4, 4],
      ],
    );
  });

  it("tell how the song came and whether it stayed on its first hook only", () => {
    assert.deepEqual(counted(H, H + 7 * 30), [
      { kind: "first", start: day(H), clickedLate: true, yearLater: false },
      {
        kind: "comeback",
        start: day(COMEBACK),
        clickedLate: false,
        yearLater: null,
      },
    ]);
  });
});
