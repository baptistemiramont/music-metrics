import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolveVersions } from "../src/tools/versions.ts";

describe("a played version", () => {
  it("counts under itself when it is stored and merged into nothing", () => {
    const { primaryIdById, newIds, mergedVersions } = resolveVersions(
      [{ id: "album", isrc: "GBAYE0000001" }],
      [{ id: "album", isrc: "GBAYE0000001" }],
    );

    assert.equal(primaryIdById.get("album"), "album");
    assert.deepEqual(newIds, []);
    assert.deepEqual([...mergedVersions], []);
  });

  it("counts for the song stored under the same ISRC, and is kept as its version", () => {
    const { primaryIdById, newIds, mergedVersions } = resolveVersions(
      [{ id: "album", isrc: "GBAYE0000001" }],
      [{ id: "single", isrc: "GBAYE0000001" }],
    );

    assert.equal(primaryIdById.get("album"), "single");
    assert.deepEqual(newIds, []);
    assert.deepEqual([...mergedVersions], [["album", "single"]]);
  });

  it("counts for the primary version at the end of its merges", () => {
    const { primaryIdById, mergedVersions } = resolveVersions(
      [{ id: "remaster" }],
      [
        { id: "remaster", mergedInto: "album" },
        { id: "album", mergedInto: "single" },
        { id: "single", isrc: "GBAYE0000001" },
      ],
    );

    assert.equal(primaryIdById.get("remaster"), "single");
    assert.deepEqual([...mergedVersions], []);
  });

  it("stops at the last stored version when the one it is merged into is gone", () => {
    const { primaryIdById } = resolveVersions(
      [{ id: "remaster" }],
      [
        { id: "remaster", mergedInto: "album" },
        { id: "album", mergedInto: "deleted" },
      ],
    );

    assert.equal(primaryIdById.get("remaster"), "album");
  });

  it("is new when neither its id nor its ISRC is stored", () => {
    const { primaryIdById, newIds } = resolveVersions(
      [{ id: "single", isrc: "GBAYE0000001" }, { id: "no-isrc" }],
      [],
    );

    assert.equal(primaryIdById.get("single"), "single");
    assert.equal(primaryIdById.get("no-isrc"), "no-isrc");
    assert.deepEqual(newIds, ["single", "no-isrc"]);
  });

  it("is a version of the first new one of the same batch with its ISRC", () => {
    const { primaryIdById, newIds, mergedVersions } = resolveVersions(
      [
        { id: "single", isrc: "GBAYE0000001" },
        { id: "album", isrc: "GBAYE0000001" },
        { id: "single", isrc: "GBAYE0000001" },
      ],
      [],
    );

    assert.equal(primaryIdById.get("album"), "single");
    assert.deepEqual(newIds, ["single"]);
    assert.deepEqual([...mergedVersions], [["album", "single"]]);
  });

  it("joins a stored song by its ISRC even when the stored one was played first in the batch", () => {
    const { primaryIdById, mergedVersions } = resolveVersions(
      [
        { id: "stored-without-isrc", isrc: "GBAYE0000001" },
        { id: "album", isrc: "GBAYE0000001" },
      ],
      [{ id: "stored-without-isrc" }],
    );

    assert.equal(primaryIdById.get("album"), "stored-without-isrc");
    assert.deepEqual([...mergedVersions], [["album", "stored-without-isrc"]]);
  });

  it("is left out when it has no id, like a local file", () => {
    const { primaryIdById, newIds } = resolveVersions(
      [{ id: null, isrc: undefined }],
      [],
    );

    assert.equal(primaryIdById.size, 0);
    assert.deepEqual(newIds, []);
  });
});
