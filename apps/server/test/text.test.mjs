import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nameHolding } from "../src/tools/text.ts";

describe("a searched text", () => {
  it("finds a name whatever its accents and capitals", () => {
    assert.equal(nameHolding("celine").test("Céline Dion"), true);
    assert.equal(nameHolding("ÉLYSÉES").test("Les Champs-Elysees"), true);
  });

  it("finds a ligature typed as its letters, and the other way", () => {
    assert.equal(nameHolding("coeur").test("Mon Cœur"), true);
    assert.equal(nameHolding("Cœur").test("Mon coeur"), true);
    assert.equal(nameHolding("strasse").test("Straße"), true);
  });

  it("finds the characters of a pattern as they are", () => {
    assert.equal(nameHolding("(live").test("Song (Live)"), true);
    assert.equal(nameHolding("a.c").test("abc"), false);
  });

  it("finds nothing else than the text", () => {
    assert.equal(nameHolding("rose").test("La vie en rouge"), false);
  });
});
