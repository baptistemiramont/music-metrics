import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { setLanguage } from "../src/services/language.ts";
import {
  formatDate,
  formatDay,
  formatLongDate,
  formatMonth,
  formatShortDay,
  formatRelease,
  formatMonthInSentence,
} from "../src/services/statsDays.ts";

afterEach(() => setLanguage("en", "en-US"));

describe("a day of the statistics", () => {
  it("is written with its year, the day before the month in English", () => {
    assert.equal(formatDate("2026-03-01"), "1 March 2026");
    setLanguage("fr", "fr-FR");
    assert.equal(formatDate("2026-03-01"), "1er mars 2026");
  });

  it("is written short over a column", () => {
    assert.equal(formatShortDay("2025-12-24"), "24 Dec");
    setLanguage("fr", "fr-FR");
    assert.equal(formatShortDay("2025-12-24"), "24 déc.");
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

describe("the first day of a month", () => {
  it("is written 1er in French, as an ordinal", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(formatDay("2026-03-01"), "1er mars");
    assert.equal(formatLongDate("2026-03-01"), "dimanche 1er mars 2026");
  });

  it("is the only one, the 11th and the 21st staying numbers", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(formatDay("2026-03-11"), "11 mars");
    assert.equal(formatDay("2026-03-21"), "21 mars");
  });

  it("stays a number in English", () => {
    assert.equal(formatLongDate("2026-03-01"), "Sunday, 1 March 2026");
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

describe("a release date", () => {
  it("is written as precisely as Spotify gives it", () => {
    assert.deepEqual(formatRelease("2026-03-06", 2026), {
      date: "6 Mar",
      toTheDay: true,
    });
    assert.deepEqual(formatRelease("2026-03", 2026), {
      date: "March 2026",
      toTheDay: false,
    });
    assert.deepEqual(formatRelease("1987", 2026), {
      date: "1987",
      toTheDay: false,
    });
  });

  it("has its year written out of the current one", () => {
    assert.equal(formatRelease("2025-03-06", 2026).date, "6 Mar 2025");
  });

  it("is written in French", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(formatRelease("2026-03-01", 2026).date, "1er mars");
    assert.equal(formatRelease("2025-12-16", 2026).date, "16 déc. 2025");
    assert.equal(formatRelease("2026-03", 2026).date, "mars 2026");
  });
});

describe("a month in a sentence", () => {
  it("is short with its year, in the locale of the interface", () => {
    assert.equal(formatMonthInSentence("2025-12"), "Dec 2025");
    assert.equal(formatMonthInSentence("2025-09-24"), "Sep 2025");
    setLanguage("en", "en-GB");
    assert.equal(formatMonthInSentence("2025-09"), "Sept 2025");
    setLanguage("fr", "fr-FR");
    assert.equal(formatMonthInSentence("2025-12"), "déc. 2025");
  });

  it("is long with its year at the head of its listens", () => {
    assert.equal(formatMonthInSentence("2025-09", "long"), "September 2025");
    setLanguage("fr", "fr-FR");
    assert.equal(formatMonthInSentence("2025-09", "long"), "septembre 2025");
  });
});
