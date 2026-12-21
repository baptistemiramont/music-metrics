import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { setLanguage } from "../src/services/language.ts";
import { texts } from "../src/components/ImplementedCards/texts.ts";

// The space French puts before a percent
const NARROW = "\u202f";

afterEach(() => setLanguage("en", "en-US"));

describe("the comparison of a key number with its previous period", () => {
  it("is short in English", () => {
    const t = texts().keyNumber.short;
    assert.equal(t.less(16, "week"), "16% vs last week");
    assert.equal(t.more(8, "day"), "8% vs yesterday");
    assert.equal(t.same("month"), "Steady vs last month");
    assert.equal(t.aboutSame("recap"), "Nearly steady vs last recap");
  });

  it("is short in French", () => {
    setLanguage("fr", "fr-FR");
    const t = texts().keyNumber.short;
    assert.equal(t.less(16, "week"), `16${NARROW}% vs semaine dernière`);
    assert.equal(t.more(8, "year"), `8${NARROW}% vs année dernière`);
    assert.equal(t.same("day"), "Stable vs hier");
    assert.equal(t.aboutSame("period"), "Presque stable vs période précédente");
  });

  it("keeps the whole sentence for its tooltip", () => {
    setLanguage("fr", "fr-FR");
    assert.equal(
      texts().keyNumber.less(16, "week"),
      `16${NARROW}% de moins qu'au même moment la semaine dernière`,
    );
  });
});
