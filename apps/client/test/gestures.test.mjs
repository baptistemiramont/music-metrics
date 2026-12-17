import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  backProgress,
  isBack,
  isInstalled,
  isPull,
  pullDescent,
  pullProgress,
  swipeDirection,
} from "../src/services/gestures.ts";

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

describe("the back gesture, from the left edge", () => {
  it("goes back past 80 pixels to the right", () => {
    assert.equal(isBack(glide(10, 80)), true);
    assert.equal(isBack(glide(10, 79)), false);
  });

  it("starts from the band of the left edge only", () => {
    assert.equal(isBack(glide(20, 120)), true);
    assert.equal(isBack(glide(21, 120)), false);
  });

  it("is none when the glide is more vertical than horizontal", () => {
    assert.equal(isBack(glide(10, 90, 100)), false);
  });

  it("shows how far it went, from 0 to 1", () => {
    assert.equal(backProgress(glide(10, 40)), 0.5);
    assert.equal(backProgress(glide(10, 200)), 1);
    assert.equal(backProgress(glide(10, -30)), 0);
  });
});

describe("the pull to refresh", () => {
  const pull = (dy, dx = 0) => ({ start: { x: 200, y: 100 }, dx, dy });

  it("refreshes past 70 pixels down", () => {
    assert.equal(isPull(pull(70)), true);
    assert.equal(isPull(pull(69)), false);
  });

  it("is none when the glide is more horizontal than vertical", () => {
    assert.equal(isPull(pull(75, 80)), false);
  });

  it("shows how far it went, from 0 to 1", () => {
    assert.equal(pullProgress(pull(35)), 0.5);
    assert.equal(pullProgress(pull(-35)), 0);
  });

  it("brings its sign down at half the pace of the finger, 64 pixels at most", () => {
    assert.equal(pullDescent(pull(40)), 20);
    assert.equal(pullDescent(pull(200)), 64);
    assert.equal(pullDescent(pull(-10)), 0);
  });
});

describe("the app installed on the home screen", () => {
  const display = (standalone) => ({
    matchMedia: (query) => ({
      matches: standalone && query === "(display-mode: standalone)",
    }),
  });

  it("is told by Safari on an iPhone", () => {
    assert.equal(isInstalled({ standalone: true }, display(false)), true);
  });

  it("is told by the display mode elsewhere", () => {
    assert.equal(isInstalled({}, display(true)), true);
  });

  it("is not a page in the browser", () => {
    assert.equal(isInstalled({ standalone: false }, display(false)), false);
  });
});
