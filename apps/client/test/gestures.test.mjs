import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { swipeDirection } from "../src/services/gestures.ts";

// A glide of the finger on a phone 390 pixels wide, from x, mid-screen.
const width = 390;
const glide = (x, dx, dy = 0) => ({ start: { x, y: 400 }, dx, dy });

describe("the direction of a swipe between the tabs", () => {
  it("is the next tab when the finger moves to the left", () => {
    assert.equal(swipeDirection(glide(300, -80), width), 1);
  });

  it("is the tab before when the finger moves to the right", () => {
    assert.equal(swipeDirection(glide(100, 80), width), -1);
  });

  it("is none under 60 pixels", () => {
    assert.equal(swipeDirection(glide(300, -59), width), 0);
    assert.equal(swipeDirection(glide(300, -60), width), 1);
  });

  it("is none unless the glide is twice as horizontal as vertical", () => {
    assert.equal(swipeDirection(glide(300, -80, 41), width), 0);
    assert.equal(swipeDirection(glide(300, -80, -40), width), 1);
  });

  it("is none from the edges, left to the browser and the back gesture", () => {
    assert.equal(swipeDirection(glide(20, 80), width), 0);
    assert.equal(swipeDirection(glide(370, -80), width), 0);
    assert.equal(swipeDirection(glide(21, 80), width), -1);
    assert.equal(swipeDirection(glide(369, -80), width), 1);
  });
});
