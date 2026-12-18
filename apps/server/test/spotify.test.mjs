import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, before, describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { QueuedHttpClient } = await importBuilt("./test/spotify.entry.ts");

describe("a request to Spotify", () => {
  // Answers as Spotify does a play it starts: no content.
  let server;
  let url;
  before(async () => {
    server = createServer((_, res) => {
      res.statusCode = 204;
      res.end();
    }).listen(0, "127.0.0.1");
    await once(server, "listening");
    url = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => server.close());

  it("succeeds when Spotify answers with no content", async () => {
    const client = new QueuedHttpClient(url, {});

    const response = await client.put("/me/player/play", {
      data: { uris: ["spotify:track:id"] },
    });

    assert.equal(response.status, 204);
  });
});
