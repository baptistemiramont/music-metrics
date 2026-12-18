import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { QueuedHttpClientFactory, QuotaExceededError, requestSource } =
  await importBuilt("./test/spotifyRequests.entry.ts");

// Answers as Spotify does: refused once by a rate limit on /burst, by the
// quota for an hour on /quota, failing on /fail, and answered anywhere else.
// Counts the requests it was sent.
async function fakeSpotify() {
  const received = [];
  let bursts = 0;
  const http = createServer((req, res) => {
    received.push(req.url);
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/burst" && bursts === 0) {
      bursts += 1;
      res.statusCode = 429;
      res.setHeader("Retry-After", "0");
      res.end(JSON.stringify({ error: { status: 429 } }));
      return;
    }
    if (req.url === "/quota") {
      res.statusCode = 429;
      res.setHeader("Retry-After", "3600");
      res.end(
        JSON.stringify({ error: { status: 429, reason: "QUOTA_EXCEEDED" } }),
      );
      return;
    }
    if (req.url === "/fail") {
      res.statusCode = 500;
      res.end("{}");
      return;
    }
    res.end(JSON.stringify({ ok: true }));
  }).listen(0, "127.0.0.1");
  await once(http, "listening");
  after(() => http.close());
  return { api: `http://127.0.0.1:${http.address().port}`, received };
}

// A queue to the fake Spotify, and the requests it said it sent.
async function countedQueue() {
  const spotify = await fakeSpotify();
  const sent = [];
  const factory = new QueuedHttpClientFactory({
    baseURL: spotify.api,
    headers: {},
    onSent: (request) => sent.push(request),
  });
  return { client: factory.createClient({}), sent, spotify };
}

const sources = (sent) => sent.map(({ source }) => source);
const outcomes = (sent) => sent.map(({ outcome }) => outcome);

describe("the requests the queue sends Spotify", () => {
  it("count under the source they were sent for, once answered", async () => {
    const { client, sent } = await countedQueue();

    await requestSource.run("imports", () => client.get("/tracks"));

    assert.deepEqual(sources(sent), ["imports"]);
    assert.deepEqual(outcomes(sent), ["answered"]);
    assert.ok(sent[0].sentAt instanceof Date);
  });

  it("count as anything else when no work named its source", async () => {
    const { client, sent } = await countedQueue();

    await client.get("/me/playlists");

    assert.deepEqual(sources(sent), ["other"]);
  });

  it("name their endpoint without the ids nor the parameters", async () => {
    const { client, sent } = await countedQueue();

    await client.get("/albums/4aawyAB9vmqN3uQ7FjRGTy/tracks?limit=50");

    assert.equal(sent[0].endpoint, "/albums/{id}/tracks");
  });

  it("count each time they are sent, a rate limit and the request sent again after it", async () => {
    const { client, sent, spotify } = await countedQueue();

    await requestSource.run("listens", () => client.get("/burst"));

    assert.equal(spotify.received.length, 2);
    assert.deepEqual(sources(sent), ["listens", "listens"]);
    assert.deepEqual(outcomes(sent), ["rateLimited", "answered"]);
    assert.equal(sent[0].retryAfterMs, 0);
  });

  it("count a refusal by the quota, with the time it is lifted", async () => {
    const { client, sent } = await countedQueue();

    const before = Date.now();
    await assert.rejects(
      requestSource.run("isrc", () => client.get("/quota")),
      QuotaExceededError,
    );

    assert.deepEqual(outcomes(sent), ["quota"]);
    assert.equal(sent[0].source, "isrc");
    assert.ok(sent[0].until.getTime() >= before + 3600 * 1000);
  });

  it("do not count a request never sent, its path blocked by the quota", async () => {
    const { client, sent, spotify } = await countedQueue();
    await assert.rejects(client.get("/quota"), QuotaExceededError);

    await assert.rejects(client.get("/quota"), QuotaExceededError);

    assert.equal(spotify.received.length, 1);
    assert.equal(sent.length, 1);
  });

  it("count a failure", async () => {
    const { client, sent } = await countedQueue();

    await assert.rejects(client.get("/fail"));

    assert.deepEqual(outcomes(sent), ["failed"]);
  });
});
