import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// Answers as Spotify lists the tracklist of an album, and counts what it was
// asked. Bravo holds La vie en rose, Hymne à l'amour and a version Spotify no
// longer gives.
function fakeSpotify({ failing = false } = {}) {
  const asked = [];
  return {
    asked,
    async getAlbumVersionIds(albumId) {
      asked.push(albumId);
      if (failing) {
        throw new Error("Spotify is down");
      }
      return ["rose-album", "hymne", "gone"];
    },
    async getSeveralTracks(ids) {
      const isrcs = { "rose-album": "fr-z01-95-00001", hymne: "FRZ019500003" };
      return ids.map((id) =>
        isrcs[id] ? { id, external_ids: { isrc: isrcs[id] } } : undefined,
      );
    },
  };
}

describe("the tracklist of an album", { skip: withoutDatabase }, () => {
  const { AlbumModel, InfosModel, TrackModel, Types } = queries ?? {};
  const { getAlbumSongs, keepTracklist } = queries ?? {};

  const owner = Types && new Types.ObjectId();
  const account = { _id: owner };
  const songsOf = async (albumId) =>
    (await getAlbumSongs(account, albumId)).map(({ track }) => track.id);

  before(async () => {
    await AlbumModel.insertMany(
      ["bravo", "piaf"].map((id) => ({
        id,
        name: id,
        artists: ["edith"],
        images: [],
      })),
    );
    // La vie en rose was only played from its single
    await TrackModel.insertMany(
      [
        ["rose-single", "rose-ep", "FRZ019500001"],
        ["hymne", "bravo", "FRZ019500003"],
      ].map(([id, album, isrc]) => ({
        id,
        name: id,
        album,
        artists: ["edith"],
        duration_ms: 200_000,
        isrc,
      })),
    );
    await InfosModel.insertMany(
      [
        ["rose-single", "rose-ep"],
        ["hymne", "bravo"],
        ["hymne", "piaf"],
      ].map(([id, albumId], day) => ({
        owner,
        id,
        albumId,
        primaryArtistId: "edith",
        artistIds: ["edith"],
        durationMs: 200_000,
        played_at: new Date(Date.UTC(2026, 0, 1 + day)),
      })),
    );
  });

  it("finds a song played only from another release, by the ISRC Spotify gives however it writes it", async () => {
    await keepTracklist(fakeSpotify(), "bravo");

    assert.deepEqual(await songsOf("bravo"), ["hymne", "rose-single"]);
  });

  it("is asked of Spotify once", async () => {
    const spotify = fakeSpotify();

    await keepTracklist(spotify, "bravo");

    assert.deepEqual(spotify.asked, []);
  });

  it("is not asked of Spotify for an album of local files", async () => {
    const spotify = fakeSpotify();

    await keepTracklist(spotify, "local-album-piaf");

    assert.deepEqual(spotify.asked, []);
  });

  it("leaves the album as it was when Spotify fails", async () => {
    await keepTracklist(fakeSpotify({ failing: true }), "piaf");

    assert.deepEqual(await songsOf("piaf"), ["hymne"]);
  });

  it("is asked again once Spotify failed", async () => {
    const spotify = fakeSpotify();

    await keepTracklist(spotify, "piaf");

    assert.deepEqual(spotify.asked, ["piaf"]);
  });
});
