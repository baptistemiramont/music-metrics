import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isrcOf } from "../src/tools/isrc.ts";

const trackWithIsrc = (isrc) => ({ external_ids: { isrc } });

describe("the ISRC of a version", () => {
  it("is read in its standard form", () => {
    assert.equal(isrcOf(trackWithIsrc("SE5VF1800736")), "SE5VF1800736");
  });

  it("is the same whether a label sends it lowercase or hyphenated", () => {
    assert.equal(isrcOf(trackWithIsrc("se5vf1800736")), "SE5VF1800736");
    assert.equal(isrcOf(trackWithIsrc("SE-5VF-18-00736")), "SE5VF1800736");
  });

  it("is missing when Spotify gives none", () => {
    assert.equal(isrcOf({}), undefined);
    assert.equal(isrcOf(trackWithIsrc("")), undefined);
    assert.equal(isrcOf(trackWithIsrc("  ")), undefined);
    assert.equal(isrcOf(undefined), undefined);
  });
});
