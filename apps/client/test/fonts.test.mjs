import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, it } from "node:test";

const { shellAssets } = createRequire(import.meta.url)("../public/sw-rules.js");

const file = (path) => new URL(`../public/${path}`, import.meta.url);
const html = readFileSync(file("index.html"), "utf8").replaceAll(
  "<%= assetPrefix %>",
  "",
);
const origin = "https://music.example";

const faces = [...html.matchAll(/@font-face\s*{([^}]+)}/g)].map(([, face]) => ({
  family: face.match(/font-family:\s*"([^"]+)"/)[1],
  path: face.match(/url\("([^"]+)"\)/)[1],
  // Loaded only for the names that hold one of its characters.
  onDemand: face.includes("unicode-range"),
}));

describe("the fonts of the app", () => {
  it("are IBM Plex Mono and IBM Plex Sans, served by the app", () => {
    assert.deepEqual([...new Set(faces.map((face) => face.family))].sort(), [
      "IBM Plex Mono",
      "IBM Plex Sans",
    ]);
    for (const { path } of faces) {
      assert.ok(existsSync(file(path.slice(1))), path);
    }
  });

  it("are kept offline from the first visit, when every page needs them", () => {
    const kept = shellAssets(html, origin);
    for (const { path, onDemand } of faces) {
      assert.equal(kept.includes(origin + path), !onDemand, path);
    }
  });
});
