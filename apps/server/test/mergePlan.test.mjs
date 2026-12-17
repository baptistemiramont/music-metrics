import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { approvedGroups, planMerge } from "../src/tools/mergePlan.ts";

const version = (id, isrc, listens, createdAtMs = 0) => ({
  id,
  isrc,
  listens,
  createdAtMs,
});

describe("the merge plan", () => {
  it("keeps the version with the most listens as the primary one", () => {
    const groups = planMerge([
      version("album", "GBAYE0000001", 10),
      version("single", "GBAYE0000001", 40),
      version("compilation", "GBAYE0000001", 0),
    ]);

    assert.deepEqual(groups, [
      {
        isrc: "GBAYE0000001",
        primaryId: "single",
        versionIds: ["album", "compilation"],
      },
    ]);
  });

  it("keeps the oldest version, then the smallest id, between versions as listened", () => {
    const [byAge] = planMerge([
      version("b", "GBAYE0000001", 5, 2000),
      version("a", "GBAYE0000001", 5, 1000),
    ]);
    const [byId] = planMerge([
      version("b", "GBAYE0000001", 5, 1000),
      version("a", "GBAYE0000001", 5, 1000),
    ]);

    assert.equal(byAge.primaryId, "a");
    assert.equal(byId.primaryId, "a");
  });

  it("leaves out a song with a single version", () => {
    assert.deepEqual(planMerge([version("single", "GBAYE0000001", 4)]), []);
  });

  it("lists the most listened songs first", () => {
    const groups = planMerge([
      version("a1", "GBAYE0000001", 2),
      version("a2", "GBAYE0000001", 1),
      version("b1", "GBAYE0000002", 30),
      version("b2", "GBAYE0000002", 1),
    ]);

    assert.deepEqual(
      groups.map((group) => group.isrc),
      ["GBAYE0000002", "GBAYE0000001"],
    );
  });
});

describe("the groups merged", () => {
  const planned = [
    { isrc: "GBAYE0000001", primaryId: "single", versionIds: ["album"] },
    { isrc: "GBAYE0000002", primaryId: "a", versionIds: ["b", "c"] },
  ];

  it("are the ones shown to the admin, with the same versions", () => {
    const merged = approvedGroups(planned, [
      { isrc: "GBAYE0000001", primaryId: "single", versionIds: ["album"] },
    ]);

    assert.deepEqual(merged, [planned[0]]);
  });

  it("leave out a group that found a version since it was shown", () => {
    const merged = approvedGroups(planned, [
      { isrc: "GBAYE0000002", primaryId: "a", versionIds: ["b"] },
    ]);

    assert.deepEqual(merged, []);
  });

  it("leave out a group whose primary version changed since it was shown", () => {
    const merged = approvedGroups(planned, [
      { isrc: "GBAYE0000001", primaryId: "album", versionIds: ["single"] },
    ]);

    assert.deepEqual(merged, []);
  });

  it("are none when nothing was shown", () => {
    assert.deepEqual(approvedGroups(planned, []), []);
  });
});
