import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { HttpError, QuotaExceededError, loginFailureUrl } = await importBuilt(
  "./test/loginFailure.entry.ts",
);

describe("a login Spotify does not complete", () => {
  it("sends back to the login page until the end of the quota, when Spotify refuses the profile", () => {
    const retryAt = new Date("2026-12-16T17:27:06.413Z");
    const address = new URL(
      loginFailureUrl(new QuotaExceededError("me", retryAt)),
    );

    assert.equal(
      address.origin + address.pathname,
      "https://music.example/login",
    );
    assert.equal(address.searchParams.get("error"), "quota");
    assert.equal(address.searchParams.get("until"), "2026-12-16T17:27:06.413Z");
  });

  it("sends back to the login page as refused, when Spotify does not know the account", () => {
    const refusal = new HttpError({
      status: 403,
      statusText: "Forbidden",
      body: "Check settings on developer.spotify.com/dashboard, the user may not be registered.",
    });
    const address = new URL(loginFailureUrl(refusal));

    assert.equal(address.searchParams.get("error"), "refused");
  });

  it("sends back to the login page with a failure, for any other error", () => {
    const address = new URL(loginFailureUrl(new Error("State does not match")));

    assert.equal(
      address.origin + address.pathname,
      "https://music.example/login",
    );
    assert.equal(address.searchParams.get("error"), "failed");
    assert.equal(address.searchParams.get("until"), null);
  });
});
