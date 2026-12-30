import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readLoginFailure } from "../src/services/loginFailure.ts";

const NOW = new Date("2026-12-16T14:00:00Z");
const read = (search, now = NOW) =>
  readLoginFailure(new URLSearchParams(search), now);

describe("the login page, sent back to by a login Spotify did not complete", () => {
  it("reads until when Spotify refuses the login for its quota", () => {
    assert.deepEqual(read("?error=quota&until=2026-12-16T17%3A27%3A06.413Z"), {
      reason: "quota",
      until: new Date("2026-12-16T17:27:06.413Z"),
    });
  });

  it("forgets a quota whose end has passed, opened again from the history", () => {
    assert.equal(
      read(
        "?error=quota&until=2026-12-16T17%3A27%3A06.413Z",
        new Date("2026-12-16T17:30:00Z"),
      ),
      null,
    );
  });

  it("reads that Spotify does not open the app to the account", () => {
    assert.deepEqual(read("?error=refused"), { reason: "refused" });
  });

  it("reads any other failure without an end", () => {
    assert.deepEqual(read("?error=failed"), { reason: "failed" });
  });

  it("reads a quota whose end it cannot read as a failure", () => {
    assert.deepEqual(read("?error=quota&until=soon"), { reason: "failed" });
  });

  it("finds no failure when opened as usual", () => {
    assert.equal(read(""), null);
  });
});
