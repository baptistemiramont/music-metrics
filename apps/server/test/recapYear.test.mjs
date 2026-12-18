import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  openRecapYears,
  recapBounds,
  recapYearOf,
} from "../src/tools/recapYear.ts";

const at = (iso) => new Date(iso);

describe("the recap year", () => {
  it("runs from one 1 December to the next, named after the year it ends in", () => {
    assert.deepEqual(recapBounds(2026, "UTC"), {
      start: at("2025-12-01T00:00:00Z"),
      end: at("2026-12-01T00:00:00Z"),
    });
  });

  it("starts at midnight in the time zone of the statistics", () => {
    assert.deepEqual(recapBounds(2026, "Europe/Paris"), {
      start: at("2025-11-30T23:00:00Z"),
      end: at("2026-11-30T23:00:00Z"),
    });
    assert.deepEqual(recapBounds(2026, "America/New_York"), {
      start: at("2025-12-01T05:00:00Z"),
      end: at("2026-12-01T05:00:00Z"),
    });
  });

  it("holds a listen of 30 November, late at night", () => {
    assert.equal(recapYearOf(at("2026-11-30T22:59:59Z"), "Europe/Paris"), 2026);
  });

  it("leaves a listen of 1 December to the next one", () => {
    assert.equal(recapYearOf(at("2026-11-30T23:00:00Z"), "Europe/Paris"), 2027);
    assert.equal(recapYearOf(at("2026-11-30T23:00:00Z"), "UTC"), 2026);
  });

  it("holds the listens of January to November of the year it is named after", () => {
    assert.equal(recapYearOf(at("2026-01-01T12:00:00Z"), "UTC"), 2026);
    assert.equal(recapYearOf(at("2026-06-15T12:00:00Z"), "UTC"), 2026);
  });
});

describe("the recaps open", () => {
  const firstListen = at("2024-03-10T12:00:00Z");

  it("go from the one of the first listen to the last one over, latest first", () => {
    assert.deepEqual(
      openRecapYears(firstListen, at("2026-12-18T12:00:00Z"), "Europe/Paris"),
      [2026, 2025, 2024],
    );
  });

  it("wait for 1 December, midnight in the time zone of the statistics", () => {
    assert.deepEqual(
      openRecapYears(firstListen, at("2026-11-30T22:59:59Z"), "Europe/Paris"),
      [2025, 2024],
    );
    assert.deepEqual(
      openRecapYears(firstListen, at("2026-11-30T23:00:00Z"), "Europe/Paris"),
      [2026, 2025, 2024],
    );
  });

  it("start with the next year for a first listen in December", () => {
    assert.deepEqual(
      openRecapYears(
        at("2023-12-20T12:00:00Z"),
        at("2025-01-10T12:00:00Z"),
        "UTC",
      ),
      [2024],
    );
  });

  it("are none before the first recap year of the account is over", () => {
    assert.deepEqual(
      openRecapYears(
        at("2026-02-01T12:00:00Z"),
        at("2026-06-01T12:00:00Z"),
        "UTC",
      ),
      [],
    );
    assert.deepEqual(
      openRecapYears(undefined, at("2026-06-01T12:00:00Z"), "UTC"),
      [],
    );
  });
});
