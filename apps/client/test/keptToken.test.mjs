import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openingToken, recognizedToken } from "../src/services/keptToken.ts";

describe("the public link a page opens on", () => {
  it("is the one the tab kept, when its address has none", () => {
    const address = new URLSearchParams("sort=count");

    assert.equal(openingToken(address, "shared-link"), "shared-link");
  });

  it("is the one of its address, rather than the one the tab kept", () => {
    const address = new URLSearchParams("token=other-link");

    assert.equal(openingToken(address, "shared-link"), "other-link");
  });

  it("is none, when neither the address nor the tab has one", () => {
    assert.equal(openingToken(new URLSearchParams(), undefined), null);
  });
});

describe("the public link a tab keeps once the server answered", () => {
  it("is the one sent, when the account that answered has it", () => {
    const account = { publicToken: "shared-link" };

    assert.equal(recognizedToken("shared-link", account), "shared-link");
  });

  it("is none, when the account that answered has another link", () => {
    const session = { publicToken: "own-link" };

    assert.equal(recognizedToken("shared-link", session), null);
  });

  it("is none, when the account that answered has no link", () => {
    const session = { publicToken: null };

    assert.equal(recognizedToken("shared-link", session), null);
  });

  it("is none, when no account answered", () => {
    assert.equal(recognizedToken("shared-link", null), null);
  });

  it("is none, when none was sent", () => {
    assert.equal(recognizedToken(null, { publicToken: "own-link" }), null);
  });
});
