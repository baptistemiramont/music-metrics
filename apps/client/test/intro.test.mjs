import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, it } from "node:test";

const require = createRequire(import.meta.url);
const { startsIntro } = require("../public/intro.js");

// A browser tab, on a phone or on a screen wide enough for the sider, with a
// storage of the session of its own, the landing page shown or not.
function tab({ phone, landing = false }) {
  const kept = new Map();
  return {
    matchMedia: () => ({ matches: phone }),
    document: {
      documentElement: {
        classList: { contains: (name) => landing && name === "landing-shows" },
      },
    },
    sessionStorage: {
      getItem: (key) => kept.get(key) ?? null,
      setItem: (key, value) => kept.set(key, value),
    },
  };
}

describe("the intro of the launch", () => {
  it("plays as the app opens on a phone", () => {
    assert.equal(startsIntro(tab({ phone: true })), true);
  });

  it("plays once a session, a reload going straight to the page", () => {
    const phone = tab({ phone: true });
    startsIntro(phone);
    assert.equal(startsIntro(phone), false);
  });

  it("does not play on a screen as wide as the sider needs", () => {
    assert.equal(startsIntro(tab({ phone: false })), false);
  });

  it("leaves the landing page alone, and still plays once logged in", () => {
    const visitor = tab({ phone: true, landing: true });
    assert.equal(startsIntro(visitor), false);
    assert.equal(visitor.sessionStorage.getItem("intro-played"), null);
  });

  it("draws the logo of logo.svg", () => {
    const read = (path) =>
      readFileSync(new URL(`../public/${path}`, import.meta.url), "utf8");
    // The shapes of a drawing, their place and size, their colors aside
    const shapes = (svg) =>
      [...svg.matchAll(/<(?:polyline|circle)\s[^>]*>/g)].map(([shape]) =>
        shape.match(/\b(?:points|cx|cy|r|stroke-width)="[^"]*"/g).join(" "),
      );
    const html = read("index.html");
    const intro = html.slice(html.indexOf('<div id="intro"'));
    assert.deepEqual(
      shapes(intro.slice(0, intro.indexOf("</svg>"))),
      shapes(read("logo.svg")),
    );
  });
});
