import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { startServer } from "./server.mjs";

const { url } = await startServer({
  PROMETHEUS_USERNAME: "prometheus",
  PROMETHEUS_PASSWORD: "password",
});

// The requests counted with this status, by endpoint.
async function countedRequests(status) {
  const response = await fetch(`${url}/metrics`, {
    headers: { authorization: `Basic ${btoa("prometheus:password")}` },
  });
  const line =
    /^http_requests_total\{method="GET",endpoint="(.*)",status="(\d+)"\} (\d+)$/gm;
  return Object.fromEntries(
    [...(await response.text()).matchAll(line)]
      .filter(([, , lineStatus]) => lineStatus === String(status))
      .map(([, endpoint, , count]) => [endpoint, Number(count)]),
  );
}

describe("the HTTP metrics", () => {
  it("count the addresses no route answers together", async () => {
    for (const path of ["/nope", "/nope/2", "/artist", "/spotify/nope"]) {
      assert.equal((await fetch(url + path)).status, 404);
    }

    assert.deepEqual(await countedRequests(404), { other: 4 });
  });

  it("count a route as it is declared, whatever its parameters", async () => {
    for (const path of [
      "/artist/1/stats",
      "/artist/2/stats",
      "/ARTIST/3/stats",
      "/album/1/stats",
      "/spotify/journey/forgotten/songs",
      "/spotify/recap",
      "/accounts",
    ]) {
      assert.equal((await fetch(url + path)).status, 401);
    }

    assert.deepEqual(await countedRequests(401), {
      "/artist/:id/stats": 3,
      "/album/:id/stats": 1,
      "/spotify/journey/forgotten/:items": 1,
      "/spotify/recap": 1,
      "/accounts": 1,
    });
  });
});
