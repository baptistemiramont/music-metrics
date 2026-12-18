import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";
import { fakeMusicBrainz, votes } from "./musicBrainz.mjs";

const queries = await importQueries();

const DAY_MS = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-18T12:00:00Z");
const daysAgo = (days) => new Date(now.getTime() - days * DAY_MS);

describe(
  "the genres looked up on MusicBrainz",
  { skip: withoutDatabase },
  () => {
    const { ArtistModel, findSearchHits, lookUpGenres } = queries ?? {};

    beforeEach(() => ArtistModel.deleteMany({}));

    const storeArtists = (artists) =>
      ArtistModel.insertMany(
        artists.map((artist) => ({
          name: artist.id,
          genres: [],
          images: [],
          ...artist,
        })),
      );

    const stored = (id) => ArtistModel.findOne({ id }).lean();
    const storedGenres = async (id) => (await stored(id)).genres;

    const askedFor = (requests) =>
      requests
        .filter(({ url }) => url.pathname === "/url")
        .map(
          ({ url }) => url.searchParams.get("resource").split("/artist/")[1],
        );

    it("are asked for the artists never asked, and again after 30 days for those MusicBrainz had none for", async () => {
      await storeArtists([
        { id: "new" },
        { id: "local-singer" },
        {
          id: "found",
          musicBrainzGenres: ["pop"],
          genresLookedUpAt: daysAgo(90),
        },
        {
          id: "none-lately",
          musicBrainzGenres: [],
          genresLookedUpAt: daysAgo(29),
        },
        {
          id: "none-long-ago",
          musicBrainzGenres: [],
          genresLookedUpAt: daysAgo(31),
        },
      ]);
      const { server, requests } = await fakeMusicBrainz({});

      await lookUpGenres(server, now);

      assert.deepEqual(askedFor(requests).sort(), ["new", "none-long-ago"]);
    });

    it("take the place of the genres Spotify gave, which stay when MusicBrainz has none", async () => {
      await storeArtists([
        { id: "voted", genres: ["french indie pop"] },
        { id: "unvoted", genres: ["french indie pop"] },
        { id: "bare" },
      ]);
      const { server } = await fakeMusicBrainz({
        voted: votes(["indie pop", 3], ["chanson", 1]),
        unvoted: [],
        bare: votes(["shoegaze", 2]),
      });

      await lookUpGenres(server, now);

      assert.deepEqual(
        [
          await storedGenres("voted"),
          await storedGenres("unvoted"),
          await storedGenres("bare"),
        ],
        [["indie pop", "chanson"], ["french indie pop"], ["shoegaze"]],
      );
      // Kept aside, should MusicBrainz's ever be left
      assert.deepEqual((await stored("voted")).spotifyGenres, [
        "french indie pop",
      ]);
    });

    it("stop while MusicBrainz is down, the artists left asked again later", async () => {
      await storeArtists([{ id: "first" }, { id: "down" }, { id: "last" }]);
      const { server } = await fakeMusicBrainz({
        first: votes(["rock", 1]),
        down: 503,
        last: votes(["jazz", 1]),
      });

      await assert.rejects(lookUpGenres(server, now));

      const asked = await ArtistModel.find(
        { genresLookedUpAt: { $exists: true } },
        { id: 1 },
      ).lean();
      assert.deepEqual(
        asked.map(({ id }) => id),
        ["first"],
      );
    });

    it("find an artist by a genre MusicBrainz gave it", async () => {
      await storeArtists([{ id: "dreamy" }]);
      const { server } = await fakeMusicBrainz({
        dreamy: votes(["shoegaze", 4]),
      });

      await lookUpGenres(server, now);
      const { artistsOfGenres } = await findSearchHits("Shoegaze");

      assert.deepEqual(artistsOfGenres, ["dreamy"]);
    });
  },
);
