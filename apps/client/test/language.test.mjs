import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  localeOf,
  resolveLanguage,
  setLanguage,
  translated,
} from "../src/services/language.ts";

describe("the language of the interface", () => {
  it("is the one chosen in the settings, whatever the browser", () => {
    assert.equal(resolveLanguage("en", ["fr-FR", "fr"]), "en");
    assert.equal(resolveLanguage("fr", ["en-US"]), "fr");
  });

  it("follows the first language of the browser the app speaks", () => {
    assert.equal(resolveLanguage("follow", ["fr-FR", "en-US"]), "fr");
    assert.equal(resolveLanguage("follow", ["de-DE", "en-GB", "fr"]), "en");
    assert.equal(resolveLanguage("follow", ["de-DE", "FR-ca"]), "fr");
  });

  it("is English when the browser speaks none the app speaks", () => {
    assert.equal(resolveLanguage("follow", ["de-DE", "it"]), "en");
    assert.equal(resolveLanguage("follow", []), "en");
  });

  it("follows the browser when nothing was chosen yet", () => {
    assert.equal(resolveLanguage(undefined, ["fr-BE"]), "fr");
  });
});

describe("the locale of the dates and the numbers", () => {
  it("is the browser's for the language, the first it has", () => {
    assert.equal(localeOf("fr", ["en-US", "fr-CA", "fr-FR"]), "fr-CA");
    assert.equal(localeOf("en", ["fr-FR", "en-GB"]), "en-GB");
  });

  it("is the language's own when the browser has none for it", () => {
    assert.equal(localeOf("fr", ["en-GB", "fr"]), "fr-FR");
    assert.equal(localeOf("fr", ["de-DE"]), "fr-FR");
    assert.equal(localeOf("en", ["fr-FR"]), "en-US");
  });
});

describe("the texts of the interface", () => {
  afterEach(() => setLanguage("en", "en-US"));

  const texts = translated(
    { title: "Habits", listens: (n) => `${n} listens` },
    { title: "Habitudes", listens: (n) => `${n} écoutes` },
  );

  it("are those of the language set", () => {
    assert.equal(texts().title, "Habits");
    setLanguage("fr", "fr-FR");
    assert.equal(texts().title, "Habitudes");
    assert.equal(texts().listens(3), "3 écoutes");
  });
});
