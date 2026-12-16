import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getColor, sortSeriesByWeight } from "../src/services/colors.ts";
import { getLogoPoints, indexOfMax } from "../src/services/curve.ts";

describe("the M of the logo on a curve", () => {
  it("marks the two highest peaks and the trough between them", () => {
    const minutes = [
      5022, 3760, 2522, 2959, 4321, 5173, 5526, 4099, 2804, 3348, 5207, 3810,
    ];
    assert.deepEqual(getLogoPoints(minutes), [6, 8, 10]);
  });

  it("prefers the highest peaks to the first ones", () => {
    assert.deepEqual(getLogoPoints([0, 2, 1, 9, 3, 8, 0]), [3, 4, 5]);
  });

  it("marks a single peak alone", () => {
    assert.deepEqual(getLogoPoints([1, 5, 2]), [1]);
  });

  it("marks nothing on a curve without a peak", () => {
    assert.deepEqual(getLogoPoints([]), []);
    assert.deepEqual(getLogoPoints([1, 2, 3]), []);
    assert.deepEqual(getLogoPoints([4, 4, 4, 4]), []);
  });
});

describe("the point shown before any hover", () => {
  it("is the highest one, the first of them on a tie", () => {
    assert.equal(indexOfMax([3, 9, 1, 9]), 1);
    assert.equal(indexOfMax([]), 0);
  });
});

describe("the colors of the series", () => {
  const data = [{ x: 0, a: 1, b: 5 }, { x: 1, a: 2, c: 4 }, { x: 2 }];

  it("go to the series that weigh the most", () => {
    assert.deepEqual(sortSeriesByWeight(["a", "b", "c"], data), [
      "b",
      "c",
      "a",
    ]);
  });

  it("are all different, then the same grey", () => {
    const colors = Array.from({ length: 12 }, (_, i) => getColor(i));
    assert.equal(new Set(colors.slice(0, 8)).size, 8);
    assert.deepEqual([...new Set(colors.slice(8))], ["var(--series-rest)"]);
  });
});
