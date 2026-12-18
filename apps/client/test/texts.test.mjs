import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { setLanguage } from "../src/services/language.ts";
import { texts } from "../src/services/texts.ts";

// The spaces French puts between the thousands and before a unit
const NARROW = "\u202f";

afterEach(() => setLanguage("en", "en-US"));

describe("a range of days", () => {
  it("goes from one day to the other in English", () => {
    assert.equal(
      texts().dayRange("1 Dec 2026", "18 Dec 2026"),
      "1 Dec 2026 to 18 Dec 2026",
    );
  });

  it("goes from one day to the other in French", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(
      texts().dayRange("1 déc. 2026", "18 déc. 2026"),
      "du 1 déc. 2026 au 18 déc. 2026",
    );
  });
});

describe("a range of months in French", () => {
  it("starts with de before a consonant", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(
      texts().monthRange("janv. 2026", "mars 2026"),
      "de janv. 2026 à mars 2026",
    );
  });

  it("starts with d' before a vowel", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(
      texts().monthRange("avr. 2026", "juin 2026"),
      "d'avr. 2026 à juin 2026",
    );
  });
});

describe("a time in hours and minutes", () => {
  it("is in English", () => {
    assert.equal(texts().hoursAndMinutes(2, 30), "2 hours and 30 minutes");
  });

  it("agrees with its numbers in French", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(texts().hoursAndMinutes(0, 1), "1 minute");
    assert.equal(texts().hoursAndMinutes(1, 0), "1 heure et 0 minute");
    assert.equal(texts().hoursAndMinutes(2, 30), "2 heures et 30 minutes");
  });
});

describe("the progress of an import in French", () => {
  it("writes its share and its counts the French way", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(
      texts().imports.status("En cours", 21.5, 1234, 5678),
      `En cours, 21,5${NARROW}% (1${NARROW}234/5${NARROW}678)`,
    );
  });
});
