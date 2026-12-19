import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  OTHERS,
  sharesData,
  sharesSeries,
  stepLabel,
} from "../src/services/artistShares.ts";
import { setLanguage } from "../src/services/language.ts";

const MINUTE = 60_000;

// A step of the period, its listens and those of its artists, 3 minutes each
// unless told otherwise
const step = (start, listens, artists) => ({
  start,
  listens,
  durationMs: listens * 3 * MINUTE,
  artists: artists.map(([id, of, durationMs = of * 3 * MINUTE]) => ({
    id,
    listens: of,
    durationMs,
    artist: { id, name: `Artist ${id}`, images: [] },
  })),
});

describe("the series of the artist shares", () => {
  it("colour the 8 artists the most listened to over the steps by that rank, grey the others, in the order they first show", () => {
    const steps = [
      step("2026-01-01", 100, [
        ["a", 30],
        ["b", 20],
        ["c", 15],
        ["d", 10],
        ["e", 9],
      ]),
      step("2026-02-01", 100, [
        ["f", 40],
        ["g", 8],
        ["h", 7],
        ["i", 6],
        ["j", 5],
      ]),
      step("2026-03-01", 100, [
        ["k", 4],
        ["a", 3],
      ]),
    ];

    const series = sharesSeries(steps, "number");

    assert.deepEqual(
      series.map(({ id, color }) => [id, color]),
      [
        ["a", "var(--series-2)"],
        ["b", "var(--series-3)"],
        ["c", "var(--series-4)"],
        ["d", "var(--series-5)"],
        ["e", "var(--series-6)"],
        ["f", "var(--series-1)"],
        ["g", "var(--series-7)"],
        ["h", "var(--series-8)"],
        ["i", series[8].color],
        ["j", series[9].color],
        ["k", series[10].color],
      ],
    );
    assert.ok(
      series.slice(8).every(({ color }) => !color.includes("--series")),
    );
    assert.notEqual(series[8].color, series[9].color);
    assert.equal(series[0].name, "Artist a");
  });

  it("rank the artists by their time when the account measures it", () => {
    const steps = [
      step("2026-01-01", 10, [
        ["a", 5],
        ["b", 1, 30 * MINUTE],
      ]),
    ];

    assert.deepEqual(
      sharesSeries(steps, "duration").map(({ id, color }) => [id, color]),
      [
        ["a", "var(--series-2)"],
        ["b", "var(--series-1)"],
      ],
    );
  });

  it("colour the artists that tie by their id, whatever step they first show in", () => {
    const steps = [
      step("2026-01-01", 5, [["b", 5]]),
      step("2026-02-01", 5, [["a", 5]]),
    ];

    assert.deepEqual(
      sharesSeries(steps, "number").map(({ id, color }) => [id, color]),
      [
        ["b", "var(--series-2)"],
        ["a", "var(--series-1)"],
      ],
    );
  });
});

describe("the data of the artist shares", () => {
  it("share the listening of each step among its artists and the others, in percent", () => {
    const steps = [
      step("2026-01-01", 20, [
        ["a", 10],
        ["b", 5],
      ]),
      step("2026-02-01", 4, [["b", 4]]),
    ];
    const series = sharesSeries(steps, "number");

    assert.deepEqual(sharesData(steps, series, "number"), [
      { x: 0, a: 50, b: 25, [OTHERS]: 25 },
      { x: 1, a: 0, b: 100, [OTHERS]: 0 },
    ]);
  });

  it("share the time of each step when the account measures it", () => {
    const steps = [
      step("2026-01-01", 10, [
        ["a", 5, 6 * MINUTE],
        ["b", 1, 15 * MINUTE],
      ]),
    ];
    const series = sharesSeries(steps, "duration");

    assert.deepEqual(sharesData(steps, series, "duration"), [
      { x: 0, a: 20, b: 50, [OTHERS]: 30 },
    ]);
  });
});

describe("the name of a step", () => {
  afterEach(() => setLanguage("en", "en-US"));

  it("is its day, its week from its first day, its month with its year or its year", () => {
    assert.deepEqual(
      ["day", "week", "month", "year"].map((unit) =>
        stepLabel(unit, "2026-03-01"),
      ),
      ["1 Mar", "Week of 1 Mar", "March 2026", "2026"],
    );
    setLanguage("fr", "fr-FR");
    assert.deepEqual(
      ["day", "week", "month", "year"].map((unit) =>
        stepLabel(unit, "2026-03-01"),
      ),
      ["1er mars", "Semaine du 1er mars", "mars 2026", "2026"],
    );
  });

  it("is the day sent, whatever the time zone of the browser", () => {
    assert.equal(stepLabel("day", "2026-12-31"), "31 Dec");
  });
});
