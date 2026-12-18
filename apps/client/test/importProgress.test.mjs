import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  importPercent,
  importStatus,
  spotifyProgress,
} from "../src/services/importProgress.ts";

const anImport = (fields) => ({
  _id: "import",
  createdAt: "2026-12-18T10:00:00.000Z",
  user: "listener",
  type: "full-privacy",
  current: 1234,
  total: 5678,
  status: "progress",
  ...fields,
});

const timeOf = (date) => `${date.getUTCHours()}:${date.getUTCMinutes()}`;

describe("the share of an import done", () => {
  it("is rounded down", () => {
    assert.equal(importPercent(anImport({ current: 998, total: 1000 })), 99);
  });

  it("is never 100% before it succeeded, while it stores its last listens", () => {
    assert.equal(importPercent(anImport({ current: 1000, total: 1000 })), 99);
    assert.equal(
      importPercent(
        anImport({ status: "success", current: 1000, total: 1000 }),
      ),
      100,
    );
  });

  it("is none for files without listens", () => {
    assert.equal(importPercent(anImport({ current: 0, total: 0 })), 0);
  });
});

describe("the status of an import", () => {
  it("gives its share done while it runs", () => {
    assert.equal(importStatus(anImport({})), "In progress, 21% (1234/5678)");
  });

  it("gives its share done once paused", () => {
    assert.equal(
      importStatus(anImport({ status: "paused" })),
      "Paused, 21% (1234/5678)",
    );
  });

  it("gives its share done once failed, as it can be retried", () => {
    assert.equal(
      importStatus(anImport({ status: "failure" })),
      "Failed, 21% (1234/5678)",
    );
  });

  it("gives no share once it succeeded", () => {
    assert.equal(
      importStatus(anImport({ status: "success", current: 5678 })),
      "Success (5678/5678)",
    );
  });

  it("says it was cleaned up, failed or paused before", () => {
    assert.equal(
      importStatus(anImport({ status: "failure-removed" })),
      "Cleaned up (1234/5678)",
    );
  });
});

describe("where a running import is with Spotify", () => {
  it("counts the songs looked up, out of those to look up", () => {
    assert.deepEqual(
      spotifyProgress(anImport({ lookups: { done: 100, total: 120 } }), timeOf),
      ["Looked up on Spotify: 100 of 120"],
    );
  });

  it("tells until when it waits for the Spotify quota", () => {
    assert.deepEqual(
      spotifyProgress(
        anImport({
          lookups: { done: 100, total: 120 },
          quotaWaitUntil: "2026-12-18T14:32:00.000Z",
        }),
        timeOf,
      ),
      [
        "Looked up on Spotify: 100 of 120",
        "Waiting for the Spotify quota until 14:32, then goes on by itself",
      ],
    );
  });

  it("tells until when it waits for the request budget to have room again", () => {
    assert.deepEqual(
      spotifyProgress(
        anImport({
          lookups: { done: 100, total: 120 },
          quotaWaitUntil: "2026-12-18T14:32:00.000Z",
          waitReason: "budget",
        }),
        timeOf,
      ),
      [
        "Looked up on Spotify: 100 of 120",
        "The request budget is used up until 14:32, then goes on by itself",
      ],
    );
  });

  it("says nothing of the songs when none is to look up", () => {
    assert.deepEqual(
      spotifyProgress(anImport({ lookups: { done: 0, total: 0 } }), timeOf),
      [],
    );
  });

  it("says nothing once paused", () => {
    assert.deepEqual(
      spotifyProgress(
        anImport({ status: "paused", lookups: { done: 100, total: 120 } }),
        timeOf,
      ),
      [],
    );
  });
});
