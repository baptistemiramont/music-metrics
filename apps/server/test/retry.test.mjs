import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { QuotaExceededError, retryPromise } = await importBuilt(
  "./test/retry.entry.ts",
);

// A request that fails with these errors in turn, then succeeds.
function failingRequest(...errors) {
  const request = async () => {
    request.calls += 1;
    const error = errors.shift();
    if (error) {
      throw error;
    }
    return "listens";
  };
  request.calls = 0;
  return request;
}

describe("a request retried after a failure", () => {
  it("is sent again until it succeeds", async () => {
    const request = failingRequest(new Error("Spotify did not answer"));

    assert.equal(await retryPromise(request, 10, 0), "listens");
    assert.equal(request.calls, 2);
  });

  it("is not sent again past the Spotify quota, which lasts for hours", async () => {
    const retryAt = new Date(Date.now() + 14 * 60 * 60 * 1000);
    const request = failingRequest(new QuotaExceededError("me", retryAt));

    await assert.rejects(retryPromise(request, 10, 0), QuotaExceededError);
    assert.equal(request.calls, 1);
  });
});
