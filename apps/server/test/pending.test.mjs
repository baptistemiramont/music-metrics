import assert from "node:assert/strict";
import { on } from "node:events";
import { describe, it } from "node:test";

import { startServer } from "./server.mjs";

const { server, url } = await startServer({ NODE_ENV: "production" });

// Stands for GitHub, which /version asks for the last release of the
// application: it keeps every request waiting until githubAnswers is resolved.
const realFetch = globalThis.fetch;
const githubAnswers = Promise.withResolvers();
globalThis.fetch = async (address, options) => {
  if (new URL(address).hostname !== "api.github.com") {
    return realFetch(address, options);
  }
  await githubAnswers.promise;
  return Response.json([
    { tag_name: "1.0.0", published_at: "2026-01-01T00:00:00Z" },
  ]);
};

// Sends requests whose clients leave without waiting for the answer.
async function sendAndLeave(path, count) {
  const leaving = new AbortController();
  const received = on(server, "request");
  const requests = Array.from({ length: count }, () =>
    realFetch(url + path, { signal: leaving.signal }),
  );
  for (let i = 0; i < count; i += 1) {
    await received.next();
  }
  leaving.abort();
  await Promise.allSettled(requests);
}

describe("a route that waits for another service", () => {
  it("refuses the requests beyond 20 pending ones, until they are answered", async (t) => {
    t.after(githubAnswers.resolve);
    await sendAndLeave("/version", 20);

    const refused = await realFetch(`${url}/version`, {
      signal: AbortSignal.timeout(2000),
    });
    assert.equal(refused.status, 503);
    assert.equal((await refused.json()).code, "TOO_MANY_PENDING_REQUESTS");
    assert.equal((await realFetch(`${url}/me`)).status, 200);

    githubAnswers.resolve();
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal((await realFetch(`${url}/version`)).status, 200);
  });

  it("answers 20 requests at once", async () => {
    const responses = await Promise.all(
      Array.from({ length: 20 }, () => realFetch(`${url}/version`)),
    );

    assert.deepEqual(
      responses.map((response) => response.status),
      Array(20).fill(200),
    );
  });
});
