import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { setLanguage } from "../src/services/language.ts";
import {
  formatDate,
  formatDay,
  formatMonth,
} from "../src/services/statsDays.ts";

afterEach(() => setLanguage("en", "en-US"));

describe("a day of the statistics", () => {
  it("is written with its year, the day before the month in English", () => {
    assert.equal(formatDate("2026-03-01"), "1 March 2026");
    setLanguage("fr", "fr-FR");
    assert.equal(formatDate("2026-03-01"), "1 mars 2026");
  });

  it("is written without its year in a recap", () => {
    assert.equal(formatDay("2025-12-24"), "24 December");
    setLanguage("fr", "fr-FR");
    assert.equal(formatDay("2025-12-24"), "24 décembre");
  });

  it("is the day sent, whatever the time zone of the browser", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(formatDate("2026-12-31"), "31 décembre 2026");
  });
});

describe("a month of the statistics", () => {
  it("is short on a chart, long with its year in a text", () => {
    const december = { year: 2025, month: 12 };
    assert.equal(formatMonth(december, "short"), "Dec");
    assert.equal(formatMonth(december, "long"), "December 2025");
    setLanguage("fr", "fr-CA");
    assert.equal(formatMonth(december, "short"), "déc.");
    assert.equal(formatMonth(december, "long"), "décembre 2025");
  });
});
