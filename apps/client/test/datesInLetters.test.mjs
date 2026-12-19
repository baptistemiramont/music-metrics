import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatInLetters,
  formatRangeInLetters,
} from "../src/services/datesInLetters.ts";

const short = (locale) =>
  new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });

describe("a range of days", () => {
  it("starts on the 1er in French, within a month or across months", () => {
    const first = new Date(2026, 0, 1);
    assert.equal(
      formatRangeInLetters(
        short("fr-FR"),
        first,
        new Date(2026, 0, 19),
        " au ",
      ),
      "1er au 19 janv.",
    );
    assert.equal(
      formatRangeInLetters(
        short("fr-FR"),
        first,
        new Date(2026, 11, 19),
        " au ",
      ),
      "1er janv. au 19 déc.",
    );
  });

  it("ends on the 1er in French too", () => {
    assert.equal(
      formatRangeInLetters(
        short("fr-CA"),
        new Date(2026, 1, 20),
        new Date(2026, 2, 1),
        " au ",
      ),
      "20 févr. au 1er mars",
    );
  });

  it("is a single day when it starts and ends on it", () => {
    const first = new Date(2026, 2, 1);
    assert.equal(
      formatRangeInLetters(short("fr-FR"), first, first, " au "),
      "1er mars",
    );
  });

  it("starts and ends on the 1er across two years", () => {
    const withYear = new Intl.DateTimeFormat("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    assert.equal(
      formatRangeInLetters(
        withYear,
        new Date(2025, 11, 1),
        new Date(2026, 0, 1),
        " au ",
      ),
      "1er déc. 2025 au 1er janv. 2026",
    );
  });

  it("follows the format of the dates, French in an English interface", () => {
    assert.equal(
      formatRangeInLetters(
        short("fr-FR"),
        new Date(2026, 0, 1),
        new Date(2026, 0, 19),
        " to ",
      ),
      "1er to 19 janv.",
    );
  });

  it("keeps its numbers in English", () => {
    assert.equal(
      formatRangeInLetters(
        short("en-GB"),
        new Date(2026, 0, 1),
        new Date(2026, 0, 19),
        " to ",
      ),
      "1 to 19 Jan",
    );
  });
});

describe("a date in figures", () => {
  it("stays as it is in French", () => {
    const figures = new Intl.DateTimeFormat("fr-FR", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    });
    assert.equal(formatInLetters(figures, new Date(2026, 2, 1)), "01/03/2026");
  });
});
