import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isOngoing,
  monthRows,
  shares,
  startsEra,
  stretchMonths,
  weekRows,
} from "../src/services/timeline.ts";

const SUNDAY = 0;
const MONDAY = 1;

const month = (year, m, plays, minutes = plays * 3) => ({
  _id: { year, month: m },
  plays,
  durationMs: minutes * 60_000,
});
const count = (id, plays, minutes = plays * 3) => ({
  _id: id,
  plays,
  durationMs: minutes * 60_000,
});

describe("the months of an artist", () => {
  const timeline = (today) => ({
    months: [month(2025, 11, 10), month(2026, 2, 30)],
    overall: {
      months: [month(2025, 11, 40), month(2025, 12, 80), month(2026, 2, 60)],
    },
    today,
  });

  it("run from the first listen to this month, the months without one at 0", () => {
    const rows = monthRows(timeline("2026-04-15"), "number");
    assert.deepEqual(
      rows.map((row) => [row.month, row.y]),
      [
        ["2025-11", 10],
        ["2025-12", 0],
        ["2026-01", 0],
        ["2026-02", 30],
        ["2026-03", 0],
        ["2026-04", 0],
      ],
    );
  });

  it("give the share of all the listening of each month", () => {
    const rows = monthRows(timeline("2026-02-01"), "number");
    assert.deepEqual(
      rows.map((row) => row.share),
      [25, 0, 0, 50],
    );
  });

  it("count minutes when the stats are by duration", () => {
    const rows = monthRows(timeline("2026-02-01"), "duration");
    assert.deepEqual(
      rows.map((row) => row.y),
      [30, 0, 0, 90],
    );
  });
});

describe("the share of each hour", () => {
  it("is set beside the share of all the listening", () => {
    const item = [count(9, 3), count(22, 1)];
    const overall = [count(9, 10), count(13, 30), count(22, 10)];
    assert.deepEqual(shares([9, 13, 22], item, overall, "number"), [
      { x: 9, y: 75, usual: 20 },
      { x: 13, y: 0, usual: 60 },
      { x: 22, y: 25, usual: 20 },
    ]);
  });

  it("is 0 everywhere without any listening", () => {
    assert.deepEqual(shares([9], [], [], "number"), [{ x: 9, y: 0, usual: 0 }]);
  });
});

describe("an era", () => {
  it("goes on while it led this month or the one before", () => {
    const today = "2026-04-15";
    assert.equal(isOngoing({ to: "2026-04" }, today), true);
    assert.equal(isOngoing({ to: "2026-03" }, today), true);
    assert.equal(isOngoing({ to: "2026-02" }, today), false);
  });

  it("is started by a first deep dive from 2 months before it to its end", () => {
    const eras = [{ from: "2025-06", to: "2025-09" }];
    assert.equal(startsEra({ start: "2025-04-02" }, eras), true);
    assert.equal(startsEra({ start: "2025-09-30" }, eras), true);
    assert.equal(startsEra({ start: "2025-03-31" }, eras), false);
    assert.equal(startsEra({ start: "2025-10-01" }, eras), false);
    assert.equal(startsEra(undefined, eras), false);
  });
});

describe("the weeks of an artist or a song", () => {
  it("mark the weeks of each deep dive or hook", () => {
    const dive = {
      kind: "first",
      start: "2026-01-13",
      weeks: 2,
      plays: 40,
      ongoing: false,
    };
    const rows = weekRows(
      // Sunday 4 January 2026
      { firstWeek: "2026-01-04", weeks: [1, 20, 20, 0] },
      [dive],
    );
    assert.deepEqual(
      rows.map((row) => [row.x, row.y, row.stretch?.plays]),
      [
        [0, 1, undefined],
        [1, 20, 40],
        [2, 20, 40],
        [3, 0, undefined],
      ],
    );
  });
});

describe("the months of a hook", () => {
  it("run from its first listen to the end of its last week", () => {
    // Tuesday 27 January 2026, in the week of Monday 26 January: its 2 weeks
    // end on Sunday 8 February, its first one on Sunday 1 February
    const hook = { start: "2026-01-27", weeks: 2 };
    assert.deepEqual(stretchMonths(hook, "2026-12-19", MONDAY), {
      from: "2026-01",
      to: "2026-02",
    });
    assert.deepEqual(
      stretchMonths({ ...hook, weeks: 1 }, "2026-12-19", MONDAY),
      { from: "2026-01", to: "2026-02" },
    );
  });

  it("end their weeks on Saturday when the account starts them on Sunday", () => {
    // In the week of Sunday 25 January, which ends on Saturday 31 January
    const hook = { start: "2026-01-27", weeks: 1 };
    assert.deepEqual(stretchMonths(hook, "2026-12-19", SUNDAY), {
      from: "2026-01",
      to: "2026-01",
    });
  });

  it("stop at this month while the hook goes on", () => {
    // Its week ends on Sunday 3 January 2027
    const hook = { start: "2026-12-29", weeks: 1 };
    assert.deepEqual(stretchMonths(hook, "2026-12-30", MONDAY), {
      from: "2026-12",
      to: "2026-12",
    });
  });
});
