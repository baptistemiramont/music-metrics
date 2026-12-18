import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fakeMusicBrainz, votes } from "./musicBrainz.mjs";
import { importBuilt } from "./server.mjs";

const { genresOnMusicBrainz, MusicBrainzUnavailableError } = await importBuilt(
  "./test/musicBrainz.entry.ts",
);

describe("the genres of an artist on MusicBrainz", () => {
  it("are the 6 its community votes the most for, found by its Spotify link", async () => {
    const { server } = await fakeMusicBrainz({
      rapper: votes(
        ["Hip Hop", 9],
        ["french hip hop", 0],
        ["Trap", 4],
        ["boom bap", 7],
        ["jazz rap", 2],
        ["conscious hip hop", 3],
        ["pop rap", 1],
        ["drill", 1],
      ),
    });

    const genres = await genresOnMusicBrainz("rapper", server);

    assert.deepEqual(genres, [
      "hip hop",
      "boom bap",
      "trap",
      "conscious hip hop",
      "jazz rap",
      "pop rap",
    ]);
  });

  it("are none for an artist MusicBrainz does not know", async () => {
    const { server } = await fakeMusicBrainz({});

    assert.deepEqual(await genresOnMusicBrainz("unknown", server), []);
  });

  it("are none for an answer that cannot be read", async () => {
    const { server } = await fakeMusicBrainz({ garbled: "unreadable" });

    assert.deepEqual(await genresOnMusicBrainz("garbled", server), []);
  });

  it("cannot be asked while MusicBrainz cannot be reached", async () => {
    const { server } = await fakeMusicBrainz({});
    // No server listens on port 9 of the loopback
    const unreachable = { ...server, api: "http://127.0.0.1:9" };

    await assert.rejects(
      genresOnMusicBrainz("singer", unreachable),
      MusicBrainzUnavailableError,
    );
  });

  it("cannot be asked while MusicBrainz limits or is down", async () => {
    const { server } = await fakeMusicBrainz({ limited: 429, down: 503 });

    await assert.rejects(
      genresOnMusicBrainz("limited", server),
      MusicBrainzUnavailableError,
    );
    await assert.rejects(
      genresOnMusicBrainz("down", server),
      MusicBrainzUnavailableError,
    );
  });

  it("are asked under the name of the app and the address of its code, as MusicBrainz asks", async () => {
    const { server, requests } = await fakeMusicBrainz({
      singer: votes(["pop", 1]),
    });

    await genresOnMusicBrainz("singer", server);

    assert.equal(requests.length, 2);
    for (const { userAgent } of requests) {
      assert.equal(
        userAgent,
        "MusicMetrics ( https://github.com/baptistemiramont/music-metrics )",
      );
    }
  });
});
