import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { limitPending } = await importBuilt("./src/tools/middleware.ts");

// A route that waits for another service, which answers once answer() is
// called.
function waitingRoute() {
  const answers = Promise.withResolvers();
  const handler = limitPending(() => answers.promise);
  return { answer: answers.resolve, call: () => handler({}, {}) };
}

describe("a route that waits for another service", () => {
  it("refuses the requests beyond 20 pending ones, until they are answered", async () => {
    const route = waitingRoute();
    const pending = Array.from({ length: 20 }, route.call);
    const refused = route.call();

    // Answered before the check: were it not refused, it would wait forever.
    route.answer();
    await assert.rejects(refused, { code: "TOO_MANY_PENDING_REQUESTS" });
    await Promise.all(pending);
    await route.call();
  });

  it("frees the place of a request that fails", async () => {
    const handler = limitPending(async () => {
      throw new Error("Spotify did not answer");
    });
    await Promise.allSettled(Array.from({ length: 20 }, () => handler({}, {})));

    await assert.rejects(handler({}, {}), {
      message: "Spotify did not answer",
    });
  });
});
