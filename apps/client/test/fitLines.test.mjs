import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fitLines } from "../src/services/fitLines.ts";

// Every character is half the font size wide
const measure = (text, size) => text.length * size * 0.5;

describe("a name on the image of a recap", () => {
  it("fits on one line at the largest size", () => {
    assert.deepEqual(fitLines("petal", 100, 2, [40, 30], measure), {
      size: 40,
      lines: ["petal"],
    });
  });

  it("wraps before it shrinks", () => {
    // 13 characters at 40 are 260 wide, each word fits in 120
    assert.deepEqual(fitLines("Ariana Grande", 120, 2, [40, 30], measure), {
      size: 40,
      lines: ["Ariana", "Grande"],
    });
  });

  it("shrinks when two lines are not enough at the largest size", () => {
    assert.deepEqual(
      fitLines("hate that i made you love me", 160, 2, [40, 20], measure),
      { size: 20, lines: ["hate that i made", "you love me"] },
    );
  });

  it("is cut on its last line only when even the smallest size does not fit", () => {
    const long = fitLines("aaaa bbbb cccc dddd eeee", 50, 2, [20], measure);

    assert.deepEqual(long, { size: 20, lines: ["aaaa", "bbbb…"] });
    for (const line of long.lines) {
      assert.ok(measure(line, 20) <= 50);
    }
  });

  it("cuts a word longer than the line, never overflows", () => {
    const word = fitLines("Supercalifragilistic", 50, 2, [20], measure);

    assert.deepEqual(word.lines, ["Supe…"]);
    assert.ok(measure(word.lines[0], 20) <= 50);
  });
});
