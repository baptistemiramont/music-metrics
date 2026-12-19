import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { initialOf } from "../src/services/user.ts";

describe("the initial of an account, its picture", () => {
  it("is the first letter of its name, in capital", () => {
    assert.equal(initialOf("alex"), "A");
    assert.equal(initialOf("élodie"), "É");
  });

  it("keeps an emoji whole, though it takes two code units", () => {
    assert.equal(initialOf("🎧dj"), "🎧");
  });

  it("is empty for an empty name", () => {
    assert.equal(initialOf(""), "");
  });
});
