import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readBannedArtists } from "../src/tools/bannedArtists.ts";

// A library file of the account data, banning the artists of these URIs.
const libraryFile = (...uris) => ({
  tracks: [],
  bannedArtists: uris.map((uri) => ({ name: "An artist", uri })),
});

describe("the artists banned on Spotify", () => {
  it("are read from their URI", () => {
    assert.deepEqual(
      readBannedArtists([
        libraryFile(
          "spotify:artist:4tZwfgrHOc3mvqYlEYSvVi",
          "spotify:artist:0TnOYISbd1XYRBk9myaseg",
        ),
      ]),
      ["4tZwfgrHOc3mvqYlEYSvVi", "0TnOYISbd1XYRBk9myaseg"],
    );
  });

  it("leave out what is not an artist", () => {
    assert.deepEqual(
      readBannedArtists([
        libraryFile(
          "spotify:track:1301WleyT98MSxVHPZCA6M",
          "spotify:artist:4tZwfgrHOc3mvqYlEYSvVi",
        ),
      ]),
      ["4tZwfgrHOc3mvqYlEYSvVi"],
    );
  });

  it("are read once, however many files ban them", () => {
    const file = libraryFile("spotify:artist:4tZwfgrHOc3mvqYlEYSvVi");

    assert.deepEqual(readBannedArtists([file, file]), [
      "4tZwfgrHOc3mvqYlEYSvVi",
    ]);
  });
});
