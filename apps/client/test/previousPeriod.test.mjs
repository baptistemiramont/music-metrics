import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import {
  changeFrom,
  previousPeriodOf,
} from "../src/services/previousPeriod.ts";

// Dates as the clock of the browser reads them, set in Paris, where the summer
// time starts on 29 March 2026
before(() => {
  process.env.TZ = "Europe/Paris";
});

const at = (local) => new Date(local);
const period = (start, end) => ({ start: at(start), end: at(end) });

describe("the previous period of a period up to now", () => {
  it("is yesterday up to the same hour, for today", () => {
    assert.deepEqual(
      previousPeriodOf(
        period("2026-12-19T00:00:00", "2026-12-19T15:20:00"),
        "day",
      ),
      period("2026-12-18T00:00:00", "2026-12-18T15:20:00"),
    );
  });

  it("is last week up to the same day and hour, for this week", () => {
    assert.deepEqual(
      previousPeriodOf(
        period("2026-12-13T00:00:00", "2026-12-16T09:00:00"),
        "week",
      ),
      period("2026-12-06T00:00:00", "2026-12-09T09:00:00"),
    );
  });

  it("is last month up to the same date and hour, for this month", () => {
    assert.deepEqual(
      previousPeriodOf(
        period("2026-12-01T00:00:00", "2026-12-19T15:20:00"),
        "month",
      ),
      period("2026-11-01T00:00:00", "2026-11-19T15:20:00"),
    );
  });

  it("ends on the last day of a shorter month before", () => {
    assert.deepEqual(
      previousPeriodOf(
        period("2026-03-01T00:00:00", "2026-03-31T22:00:00"),
        "month",
      ),
      period("2026-02-01T00:00:00", "2026-02-28T22:00:00"),
    );
  });

  it("is last year up to the same date and hour, for this year", () => {
    assert.deepEqual(
      previousPeriodOf(
        period("2028-01-01T00:00:00", "2028-02-29T08:00:00"),
        "year",
      ),
      period("2027-01-01T00:00:00", "2027-02-28T08:00:00"),
    );
  });

  it("keeps the hour of the clock across a change of time", () => {
    const { start, end } = previousPeriodOf(
      period("2026-03-30T00:00:00", "2026-03-30T15:00:00"),
      "day",
    );

    assert.deepEqual(
      [start.getHours(), end.getDate(), end.getHours()],
      [0, 29, 15],
    );
  });
});

describe("the previous period of any other period", () => {
  it("is as long and ends where it starts, for one chosen by hand", () => {
    assert.deepEqual(
      previousPeriodOf(
        period("2026-01-10T00:00:00", "2026-01-20T00:00:00"),
        "period",
      ),
      period("2025-12-31T00:00:00", "2026-01-10T00:00:00"),
    );
  });

  it("is as long and ends where it starts, for the whole history", () => {
    const whole = period("2024-06-01T10:00:00", "2026-12-19T15:20:00");
    const { start, end } = previousPeriodOf(whole, "period");

    assert.deepEqual(end, whole.start);
    assert.equal(
      end.getTime() - start.getTime(),
      whole.end.getTime() - whole.start.getTime(),
    );
  });
});

describe("the change of a total from its previous period", () => {
  it("is in whole percents, its fraction dropped", () => {
    assert.deepEqual(
      [changeFrom(100, 112.9), changeFrom(100, 87.5), changeFrom(100, 100)],
      [12, -12, 0],
    );
  });

  it("is all of it, when nothing is left", () => {
    assert.equal(changeFrom(250, 0), -100);
  });

  it("is nothing to compare, when the previous period has no listen", () => {
    assert.equal(changeFrom(0, 42), null);
    assert.equal(changeFrom(0, 0), null);
  });
});
