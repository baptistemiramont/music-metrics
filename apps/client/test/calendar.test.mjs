import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  calendarOf,
  calendarYears,
  instantsOfDay,
  levelsAmong,
  weeksRunInRows,
} from "../src/services/calendar.ts";

const days = (calendar) =>
  calendar.weeks.map((week) => week.map((cell) => cell?.day ?? null));
const SUNDAY = 0;
const MONDAY = 1;

describe("the calendar of a period", () => {
  it("shows a year in weeks from Monday, the days out of the year left blank", () => {
    // 1 January and 31 December 2026 are Thursdays
    const calendar = calendarOf("2026-01-01", "2026-12-31", 2026, {}, MONDAY);

    assert.equal(calendar.weeks.length, 53);
    assert.deepEqual(days(calendar)[0], [
      null,
      null,
      null,
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
      "2026-01-04",
    ]);
    assert.deepEqual(days(calendar)[52], [
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      null,
      null,
      null,
    ]);
  });

  it("shows a year in weeks from Sunday when the account starts its weeks on Sunday", () => {
    const calendar = calendarOf("2026-01-01", "2026-12-31", 2026, {}, SUNDAY);

    assert.equal(calendar.weeks.length, 53);
    assert.deepEqual(days(calendar)[0], [
      null,
      null,
      null,
      null,
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
    ]);
    assert.deepEqual(days(calendar)[52], [
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      null,
      null,
    ]);
  });

  it("names each month above the week of its first day", () => {
    const { months } = calendarOf("2026-01-01", "2026-12-31", 2026, {}, MONDAY);

    assert.equal(months.length, 12);
    // Sunday 1 February ends the fifth week
    assert.deepEqual(months.slice(0, 2), [
      { year: 2026, month: 1, week: 0 },
      { year: 2026, month: 2, week: 4 },
    ]);
  });

  it("shows only the days of the period in the year", () => {
    // From Wednesday 4 to Tuesday 10 March
    const calendar = calendarOf("2026-03-04", "2026-03-10", 2026, {}, SUNDAY);

    assert.deepEqual(days(calendar), [
      [
        null,
        null,
        null,
        "2026-03-04",
        "2026-03-05",
        "2026-03-06",
        "2026-03-07",
      ],
      ["2026-03-08", "2026-03-09", "2026-03-10", null, null, null, null],
    ]);
    assert.deepEqual(calendar.months, [{ year: 2026, month: 3, week: 0 }]);
  });

  it("shades the days by their rank among the days with listening", () => {
    const values = Object.fromEntries(
      [1, 2, 3, 4, 5, 6, 7, 8].map((value, i) => [`2026-03-0${i + 1}`, value]),
    );
    const calendar = calendarOf(
      "2026-03-01",
      "2026-03-09",
      2026,
      values,
      SUNDAY,
    );

    assert.deepEqual(
      calendar.weeks.flat().map((cell) => cell && [cell.value, cell.level]),
      [
        [1, 1],
        [2, 1],
        [3, 2],
        [4, 2],
        [5, 3],
        [6, 3],
        [7, 4],
        [8, 4],
        [0, 0],
        null,
        null,
        null,
        null,
        null,
      ],
    );
  });

  it("shades days of the same listening alike, the darkest", () => {
    const calendar = calendarOf(
      "2026-03-01",
      "2026-03-07",
      2026,
      { "2026-03-02": 5, "2026-03-04": 5 },
      SUNDAY,
    );

    assert.deepEqual(
      calendar.weeks[0].map((cell) => cell.level),
      [0, 4, 0, 4, 0, 0, 0],
    );
  });
});

describe("the level of a value among others", () => {
  it("shades it as the calendar shades a day, whatever their order", () => {
    const levelOf = levelsAmong([8, 0, 1, 30, 2, 0, 5, 3]);

    assert.deepEqual(
      [0, 1, 2, 3, 5, 8, 30].map(levelOf),
      [0, 1, 2, 2, 3, 4, 4],
    );
  });
});

describe("the years of the calendar of a period", () => {
  it("are those the period spans, the latest first", () => {
    assert.deepEqual(
      calendarYears("2024-11-20", "2026-03-10"),
      [2026, 2025, 2024],
    );
  });
});

describe("the way the weeks of a calendar run", () => {
  const inRows = (first, last) =>
    weeksRunInRows(calendarOf(first, last, 2026, {}, MONDAY));

  it("is in rows for a day, a week and any month", () => {
    assert.equal(inRows("2026-12-26", "2026-12-26"), true);
    assert.equal(inRows("2026-12-21", "2026-12-26"), true);
    // From a Saturday to a Monday, over 6 weeks, the most a month touches
    assert.equal(inRows("2026-08-01", "2026-08-31"), true);
  });

  it("is in columns for longer periods, up to the year", () => {
    // The Monday after the 6 weeks of August
    assert.equal(inRows("2026-08-01", "2026-09-07"), false);
    assert.equal(inRows("2026-01-01", "2026-12-31"), false);
  });

  it("follows the days shown of the year, not the whole period", () => {
    assert.equal(inRows("2025-01-01", "2026-01-10"), true);
  });
});

describe("a day of the time zone of the statistics", () => {
  it("runs from its midnight to its last instant there, whatever the zone of the browser", () => {
    assert.deepEqual(instantsOfDay("Europe/Paris", "2026-01-05"), {
      start: new Date("2026-01-04T23:00:00.000Z"),
      end: new Date("2026-01-05T22:59:59.999Z"),
    });
    assert.deepEqual(instantsOfDay("America/New_York", "2026-01-05"), {
      start: new Date("2026-01-05T05:00:00.000Z"),
      end: new Date("2026-01-06T04:59:59.999Z"),
    });
  });

  it("lasts 23 or 25 hours when the clocks change", () => {
    // Paris moves to summer time on 29 March 2026 and back on 25 October
    assert.deepEqual(instantsOfDay("Europe/Paris", "2026-03-29"), {
      start: new Date("2026-03-28T23:00:00.000Z"),
      end: new Date("2026-03-29T21:59:59.999Z"),
    });
    assert.deepEqual(instantsOfDay("Europe/Paris", "2026-10-25"), {
      start: new Date("2026-10-24T22:00:00.000Z"),
      end: new Date("2026-10-25T22:59:59.999Z"),
    });
  });
});
