import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  formatInLetters,
  formatRangeInLetters,
  formatSinceInLetters,
} from "../src/services/datesInLetters.ts";
import { setLanguage } from "../src/services/language.ts";

const short = (locale) =>
  new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });

const first = new Date(2026, 0, 1);
const nineteenth = new Date(2026, 0, 19);
const december = new Date(2026, 11, 19);

afterEach(() => setLanguage("en", "en-US"));

describe("a range of days", () => {
  it("starts on the 1er in French, within a month or across months", () => {
    assert.equal(
      formatRangeInLetters(short("fr-FR"), first, nineteenth),
      "1er au 19 janv.",
    );
    assert.equal(
      formatRangeInLetters(short("fr-FR"), first, december),
      "1er janv. au 19 déc.",
    );
  });

  it("ends on the 1er in French too", () => {
    assert.equal(
      formatRangeInLetters(
        short("fr-CA"),
        new Date(2026, 1, 20),
        new Date(2026, 2, 1),
      ),
      "20 févr. au 1er mars",
    );
  });

  it("is a single day when it starts and ends on it", () => {
    const march = new Date(2026, 2, 1);
    assert.equal(
      formatRangeInLetters(short("fr-FR"), march, march),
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
      ),
      "1er déc. 2025 au 1er janv. 2026",
    );
  });

  it("is written in French in an English interface, with French dates", () => {
    setLanguage("en", "en-US");
    assert.equal(
      formatRangeInLetters(short("fr-FR"), first, nineteenth),
      "1er au 19 janv.",
    );
  });

  it("is written in English in a French interface, with English dates", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(
      formatRangeInLetters(short("en-GB"), first, nineteenth),
      "1 to 19 Jan",
    );
    assert.equal(
      formatRangeInLetters(short("en-US"), first, december),
      "Jan 1 to Dec 19",
    );
  });

  it("keeps the dash of a language the app does not speak", () => {
    setLanguage("fr", "fr-FR");
    assert.match(
      formatRangeInLetters(short("de-DE"), first, nineteenth),
      /^1\.\s*–\s*19\. Jan\.$/,
    );
  });

  it("keeps the word or the sign of its language", () => {
    setLanguage("fr", "fr-FR");
    const spanish = formatRangeInLetters(short("es-AR"), first, december);
    assert.match(spanish, / al /);
    for (const range of [
      spanish,
      formatRangeInLetters(short("ja"), first, nineteenth),
    ]) {
      assert.doesNotMatch(range, / (au|to) /);
    }
  });
});

describe("a period from its first month to today", () => {
  const month = (locale) =>
    new Intl.DateTimeFormat(locale, { month: "short", year: "numeric" });
  const firstListen = new Date(2025, 0, 1);
  const today = new Date(2026, 11, 19);

  it("is since its first month with French dates, in an English interface", () => {
    setLanguage("en", "en-US");
    assert.equal(
      formatSinceInLetters(month("fr-FR"), firstListen, today),
      "depuis janv. 2025",
    );
  });

  it("is since its first month with English dates, in a French interface", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(
      formatSinceInLetters(month("en-GB"), firstListen, today),
      "since Jan 2025",
    );
  });

  it("is the months it covers in a language the app has no word for", () => {
    setLanguage("fr", "fr-FR");
    assert.match(
      formatSinceInLetters(month("de-DE"), firstListen, today),
      /^Jan\. 2025\s*–\s*Dez\. 2026$/,
    );
    const japanese = formatSinceInLetters(month("ja"), firstListen, today);
    assert.match(japanese, /2025.*2026/);
    assert.doesNotMatch(japanese, /depuis|since/);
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
