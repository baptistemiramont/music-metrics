import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatListensOnAlbum } from "../src/services/numbers.ts";

describe("the listens of a song on the page of its album", () => {
  it("are all of them, with those played from the album", () => {
    assert.deepEqual(formatListensOnAlbum(1234, 9), [
      "1,234 times",
      "9 from this album",
    ]);
  });

  it("are all of them alone, when all were played from the album", () => {
    assert.deepEqual(formatListensOnAlbum(9, 9), ["9 times"]);
  });

  it("say that none was played from the album", () => {
    assert.deepEqual(formatListensOnAlbum(4, 0), [
      "4 times",
      "0 from this album",
    ]);
  });
});
