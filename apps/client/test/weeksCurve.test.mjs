import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { barsOf } from "../src/services/weeksCurve.ts";

// The listens of the bars, those of the hook or the deep dive in capitals
const drawn = (bars) =>
  bars.map(({ listens, held }) => (held ? `H${listens}` : `${listens}`));

describe("the bars of the curve of a hook or a deep dive", () => {
  it("are its weeks, the 4 before it apart", () => {
    assert.deepEqual(drawn(barsOf([0, 1, 0, 2, 5, 6, 4], 3)), [
      "0",
      "1",
      "0",
      "2",
      "H5",
      "H6",
      "H4",
    ]);
  });

  it("are 12 at most for its weeks, averaging those a bar groups", () => {
    // 30 weeks, 3 to a bar: 10 bars
    const weeks = Array.from({ length: 30 }, (_, week) => week);
    const bars = barsOf([0, 0, 0, 0, ...weeks], 30);

    assert.equal(bars.length, 14);
    assert.deepEqual(drawn(bars.slice(4, 6)), ["H1", "H4"]);
    assert.deepEqual(drawn(bars.slice(-1)), ["H28"]);
  });

  it("average the last bar on the weeks it has", () => {
    // 13 weeks, 2 to a bar: the last bar has 1
    const bars = barsOf([0, 0, 0, 0, ...Array(12).fill(2), 7], 13);

    assert.equal(bars.length, 11);
    assert.deepEqual(drawn(bars.slice(-2)), ["H2", "H7"]);
  });
});
