import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

describe(
  "the artists of the songs an import stores",
  { skip: withoutDatabase },
  () => {
    const { BudgetUsedUpError, QuotaExceededError, getTracksAlbumsArtists } =
      queries ?? {};

    // A song Spotify gives, by an artist no stored song has yet
    const songBy = (artistId) => ({
      id: `song-of-${artistId}`,
      name: "song",
      duration_ms: 180_000,
      album: {
        id: `album-of-${artistId}`,
        name: "album",
        artists: [],
        images: [],
      },
      artists: [
        {
          id: artistId,
          name: artistId,
          external_urls: {},
          href: "",
          type: "artist",
          uri: "",
        },
      ],
      external_ids: {},
    });

    // Asked for an artist, refuses with this error
    const refusing = (error) => ({
      getArtist: async () => {
        throw error;
      },
    });

    it("are stored without their images while the Spotify quota lasts", async () => {
      const { artists } = await getTracksAlbumsArtists(
        "importer",
        [songBy("artist-past-the-quota")],
        refusing(new QuotaExceededError("artists", new Date())),
      );

      assert.deepEqual(
        artists.map(({ id, incomplete }) => ({ id, incomplete })),
        [{ id: "artist-past-the-quota", incomplete: true }],
      );
    });

    it("wait for the request budget rather than being stored without their images", async () => {
      const usedUp = new BudgetUsedUpError(new Date());

      await assert.rejects(
        getTracksAlbumsArtists(
          "importer",
          [songBy("artist-past-the-budget")],
          refusing(usedUp),
        ),
        (error) => error === usedUp,
      );
    });
  },
);
