import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  activeTab,
  arrivalDirection,
  arrivesAtTop,
  neighbourTab,
  tabLink,
} from "../src/services/tabs.ts";

describe("the active tab of the tab bar, on mobile", () => {
  it("is the tab of a page the tab bar holds", () => {
    assert.equal(activeTab("/"), "home");
    assert.equal(activeTab("/top/songs"), "songs");
    assert.equal(activeTab("/top/artists"), "artists");
    assert.equal(activeTab("/profile"), "profile");
  });

  it("is More for a page reached from the drawer", () => {
    assert.equal(activeTab("/history"), "more");
    assert.equal(activeTab("/top/albums"), "more");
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
    assert.equal(neighbourTab("/top/songs", 1, ""), "/top/artists");
    assert.equal(neighbourTab("/top/songs", -1, ""), "/");
    assert.equal(neighbourTab("/top/artists", 1, ""), "/profile");
  });

  it("keeps the genre from a top to another", () => {
    assert.equal(
      neighbourTab("/top/songs", 1, "?genre=rock&sort=count"),
      "/top/artists?genre=rock",
    );
    assert.equal(neighbourTab("/top/artists", 1, "?genre=rock"), "/profile");
  });

  it("is none past the ends of the row, More being no page", () => {
    assert.equal(neighbourTab("/", -1, ""), null);
    assert.equal(neighbourTab("/profile", 1, ""), null);
  });

  it("is none from a page out of the tab bar", () => {
    assert.equal(neighbourTab("/history", 1, ""), null);
    assert.equal(neighbourTab("/artist/4tZwfgrHOc3mvqYlEYSvVi", -1, ""), null);
  });

  it("is none without a swipe", () => {
    assert.equal(neighbourTab("/top/songs", 0, ""), null);
  });
});

describe("the link of a tab", () => {
  it("keeps the genre of a top for another top", () => {
    assert.equal(
      tabLink("/top/artists", "/top/songs", "?genre=hip%20hop"),
      "/top/artists?genre=hip+hop",
    );
  });

  it("is the bare page from a top without genre", () => {
    assert.equal(
      tabLink("/top/artists", "/top/songs", "?sort=count"),
      "/top/artists",
    );
  });

  it("drops the genre for a page that is no top", () => {
    assert.equal(tabLink("/profile", "/top/songs", "?genre=rock"), "/profile");
    assert.equal(tabLink("/", "/top/songs", "?genre=rock"), "/");
  });

  it("carries no genre from a page that is no top", () => {
    assert.equal(
      tabLink("/top/songs", "/history", "?genre=rock"),
      "/top/songs",
    );
  });
});

describe("the side a page arrives from, on mobile", () => {
  // A page, at its place in the history of the browser tab
  const visit = (pathname, historyIndex) => ({ pathname, historyIndex });

  it("follows the order of the tab bar between two tabs", () => {
    assert.equal(
      arrivalDirection(visit("/top/songs", 3), visit("/top/artists", 4)),
      1,
    );
    assert.equal(
      arrivalDirection(visit("/top/artists", 4), visit("/top/songs", 5)),
      -1,
    );
  });

  it("follows the order of the tab bar on going back between two tabs", () => {
    // Home was opened from Profile, and going back returns to Profile, further
    // in the row
    assert.equal(arrivalDirection(visit("/", 5), visit("/profile", 4)), 1);
  });

  it("is the right on going forward to another page", () => {
    assert.equal(
      arrivalDirection(
        visit("/top/songs", 3),
        visit("/song/7lQ8MOhq6IN2w8EYcFNSUk", 4),
      ),
      1,
    );
  });

  it("is the left on going back to another page", () => {
    assert.equal(
      arrivalDirection(
        visit("/song/7lQ8MOhq6IN2w8EYcFNSUk", 4),
        visit("/top/songs", 3),
      ),
      -1,
    );
  });

  it("is in place for a page replaced in the history", () => {
    assert.equal(
      arrivalDirection(visit("/history", 2), visit("/sessions", 2)),
      0,
    );
  });

  it("is no arrival for the same page", () => {
    assert.equal(
      arrivalDirection(visit("/top/songs", 3), visit("/top/songs/", 3)),
      null,
    );
  });

  it("is no arrival between two parts of the settings", () => {
    assert.equal(
      arrivalDirection(
        visit("/settings/account", 2),
        visit("/settings/statistics", 3),
      ),
      null,
    );
  });

  it("is an arrival between two tops, which have no row of tabs on mobile", () => {
    assert.equal(
      arrivalDirection(visit("/top/songs", 3), visit("/top/albums", 4)),
      1,
    );
  });

  it("is an arrival from an artist to another", () => {
    assert.equal(
      arrivalDirection(
        visit("/artist/4tZwfgrHOc3mvqYlEYSvVi", 2),
        visit("/artist/3TVXtAsR1Inumwj472S9r4", 3),
      ),
      1,
    );
  });

  it("is none without the place in the history", () => {
    assert.equal(
      arrivalDirection(
        visit("/history", undefined),
        visit("/sessions", undefined),
      ),
      0,
    );
  });
});

describe("the scroll of a page as it arrives", () => {
  it("starts at the top of a page opened from another", () => {
    assert.equal(arrivesAtTop("/", "/profile", false), true);
  });

  it("is the one the browser gives back to a page gone back or forward to", () => {
    assert.equal(arrivesAtTop("/profile", "/", true), false);
  });

  it("stays where it is for the same page, with a trailing slash", () => {
    assert.equal(arrivesAtTop("/top/songs", "/top/songs/", false), false);
  });
});
