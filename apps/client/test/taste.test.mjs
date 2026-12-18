import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decadesOverTime,
  everyYear,
  medianYear,
  musicalAge,
  shareOf,
} from "../src/services/taste.ts";

// The listens of a release year, 3 minutes each unless told otherwise.
const year = (released, count, durationMs = count * 180_000) => ({
  year: released,
  count,
  duration_ms: durationMs,
});

describe("the median release year", () => {
  it("is the year by which half the listens came out", () => {
    const years = [year(1975, 3), year(1994, 7), year(2021, 4)];

    assert.equal(medianYear(years, "number"), 1994);
  });

  it("weighs each year by its time when the account measures time", () => {
    const years = [
      year(1975, 3, 1_800_000),
      year(1994, 7, 1_260_000),
      year(2021, 4, 480_000),
    ];

    assert.equal(medianYear(years, "duration"), 1975);
  });

  it("is the first of two years that split the listens evenly", () => {
    assert.equal(medianYear([year(1980, 2), year(2000, 2)], "number"), 1980);
  });

  it("is unknown without a listen of a known year", () => {
    assert.equal(medianYear([], "number"), undefined);
  });
});

describe("the musical age", () => {
  it("is the age of someone who was 17 in the median release year", () => {
    assert.equal(musicalAge(1994, 2026), 49);
  });

  it("is never under 17", () => {
    assert.equal(musicalAge(2026, 2026), 17);
    assert.equal(musicalAge(2027, 2026), 17);
  });
});

describe("the release years of a period", () => {
  it("show every year from the first to the last, at 0 when nothing came out then", () => {
    assert.deepEqual(everyYear([year(1990, 2), year(1993, 1)], "number"), [
      { x: 1990, y: 2 },
      { x: 1991, y: 0 },
      { x: 1992, y: 0 },
      { x: 1993, y: 1 },
    ]);
  });

  it("show the minutes when the account measures time", () => {
    assert.deepEqual(everyYear([year(1990, 2)], "duration"), [
      { x: 1990, y: 6 },
    ]);
  });
});

describe("the share of a genre", () => {
  it("is its part of the listens, or of the time when the account measures time", () => {
    const genre = { count: 1, duration_ms: 600_000 };
    const listened = { count: 3, duration_ms: 800_000 };

    assert.equal(shareOf(genre, listened, "number"), 33.3);
    assert.equal(shareOf(genre, listened, "duration"), 75);
  });

  it("is none of nothing listened to", () => {
    const nothing = { count: 0, duration_ms: 0 };

    assert.equal(shareOf(nothing, nothing, "number"), 0);
  });
});

describe("the decades over time", () => {
  it("share each step between the 4 latest decades and the older ones", () => {
    const steps = [
      [year(1965, 1), year(1975, 1)],
      [year(1985, 1), year(1992, 1), year(1999, 1), year(2005, 1)],
    ];

    assert.deepEqual(decadesOverTime(steps, "number"), {
      decades: ["Before 1970", "1970s", "1980s", "1990s", "2000s"],
      shares: [
        { "Before 1970": 50, "1970s": 50, "1980s": 0, "1990s": 0, "2000s": 0 },
        { "Before 1970": 0, "1970s": 0, "1980s": 25, "1990s": 50, "2000s": 25 },
      ],
    });
  });

  it("leave out the older ones when no more than 4 decades were listened to", () => {
    const steps = [[year(1994, 1), year(2021, 3)]];

    assert.deepEqual(decadesOverTime(steps, "number"), {
      decades: ["1990s", "2020s"],
      shares: [{ "1990s": 25, "2020s": 75 }],
    });
  });

  it("weigh each year by its time when the account measures time", () => {
    const steps = [[year(1994, 1, 600_000), year(2021, 3, 200_000)]];

    assert.deepEqual(decadesOverTime(steps, "duration").shares, [
      { "1990s": 75, "2020s": 25 },
    ]);
  });
});
