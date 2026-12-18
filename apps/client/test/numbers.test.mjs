import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { setLanguage } from "../src/services/language.ts";
import {
  formatCompactNumber,
  formatListensOnAlbum,
  formatNumber,
  formatPercent,
  plural,
} from "../src/services/numbers.ts";

// The spaces French puts between the thousands and before a unit
const NARROW = " ";
const NO_BREAK = " ";

afterEach(() => setLanguage("en", "en-US"));

describe("the listens of a song on the page of its album", () => {
  it("are all of them, with those played from the album", () => {
    assert.deepEqual(formatListensOnAlbum(1234, 9), [
      "1,234 times",
      "9 from this album",
    ]);
  });

  it("are all of them alone, when all were played from the album", () => {
    assert.deepEqual(formatListensOnAlbum(9, 9), ["9 times"]);
  });

  it("say that none was played from the album", () => {
    assert.deepEqual(formatListensOnAlbum(4, 0), [
      "4 times",
      "0 from this album",
    ]);
  });

  it("are said in French", () => {
    setLanguage("fr", "fr-FR");
    assert.deepEqual(formatListensOnAlbum(1234, 1), [
      `1${NARROW}234 fois`,
      "1 depuis cet album",
    ]);
  });
});

describe("a number", () => {
  it("is written in the locale of the language", () => {
    assert.equal(formatNumber(4561), "4,561");
    setLanguage("fr", "fr-FR");
    assert.equal(formatNumber(4561), `4${NARROW}561`);
  });

  it("is written short on the axes of the charts", () => {
    assert.equal(formatCompactNumber(6000), "6k");
    setLanguage("fr", "fr-FR");
    assert.equal(formatCompactNumber(6000), `6${NO_BREAK}k`);
  });
});

describe("a share", () => {
  it("is written as the language writes percentages", () => {
    assert.equal(formatPercent(14.5), "14.5%");
    setLanguage("fr", "fr-FR");
    assert.equal(formatPercent(14.5), `14,5${NARROW}%`);
  });
});

describe("a count with its noun", () => {
  it("is plural from 2 in French, 0 and 1 singular", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(plural(0, "écoute"), "0 écoute");
    assert.equal(plural(1, "écoute"), "1 écoute");
    assert.equal(plural(2, "écoute"), "2 écoutes");
    assert.equal(plural(1234, "écoute"), `1${NARROW}234 écoutes`);
  });

  it("takes the plural given when it is not the noun with an s", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(plural(3, "mois", "mois"), "3 mois");
    assert.equal(
      plural(1, "nouveau titre", "nouveaux titres"),
      "1 nouveau titre",
    );
    assert.equal(
      plural(2, "nouveau titre", "nouveaux titres"),
      "2 nouveaux titres",
    );
  });

  it("is plural for any count but 1 in English", () => {
    assert.equal(plural(0, "listen"), "0 listens");
    assert.equal(plural(1, "listen"), "1 listen");
    assert.equal(plural(2, "listen"), "2 listens");
  });
});
