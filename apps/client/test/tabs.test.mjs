import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { activeTab, neighbourTab } from "../src/services/tabs.ts";

describe("the active tab of the tab bar, on mobile", () => {
  it("is the tab of a page the tab bar holds", () => {
    assert.equal(activeTab("/"), "home");
    assert.equal(activeTab("/top/songs"), "songs");
    assert.equal(activeTab("/top/artists"), "artists");
    assert.equal(activeTab("/top/albums"), "albums");
  });

  it("is More for a page reached from the drawer", () => {
    assert.equal(activeTab("/history"), "more");
    assert.equal(activeTab("/sessions"), "more");
    assert.equal(activeTab("/settings/account"), "more");
    assert.equal(activeTab("/collaborative/top/songs/average"), "more");
  });

  it("is none on the page of an artist, an album or a song", () => {
    // Reached from a top, the history or the search alike
    assert.equal(activeTab("/artist/4tZwfgrHOc3mvqYlEYSvVi"), null);
    assert.equal(activeTab("/album/2noRn2Aes5aoNVsU6iWThc"), null);
    assert.equal(activeTab("/song/7lQ8MOhq6IN2w8EYcFNSUk"), null);
  });

  it("is the same with a trailing slash", () => {
    assert.equal(activeTab("/top/songs/"), "songs");
  });
});

describe("the tab a swipe leads to", () => {
  it("is the neighbour in the order of the tab bar", () => {
    assert.equal(neighbourTab("/top/songs", 1), "/top/artists");
    assert.equal(neighbourTab("/top/songs", -1), "/");
  });

  it("is none past the ends of the row, More being no page", () => {
    assert.equal(neighbourTab("/", -1), null);
    assert.equal(neighbourTab("/top/albums", 1), null);
  });

  it("is none from a page out of the tab bar", () => {
    assert.equal(neighbourTab("/history", 1), null);
    assert.equal(neighbourTab("/artist/4tZwfgrHOc3mvqYlEYSvVi", -1), null);
  });

  it("is none without a swipe", () => {
    assert.equal(neighbourTab("/top/songs", 0), null);
  });
});
