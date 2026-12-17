import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// The period of the statistics, which holds every listen.
const start = new Date("2026-01-01");
const end = new Date("2027-01-01");

const UNIDENTIFIED = "local-unidentified";

// The songs, each on its album and credited to its artists in the order
// Spotify names them.
const songs = {
  duet: { album: "first-album", artists: ["singer", "rapper"] },
  solo: { album: "first-album", artists: ["singer"] },
  featuring: { album: "second-album", artists: ["another-singer", "rapper"] },
  encore: { album: "second-album", artists: ["rapper"] },
  [UNIDENTIFIED]: { album: UNIDENTIFIED, artists: [UNIDENTIFIED] },
};

// The items of each slice, by their ids, and their counts.
const idsOf = (tops, field) =>
  tops.map(({ _id, [field]: items, counts }) => ({
    _id,
    [field]: items.map(({ id }) => id),
    counts,
  }));

describe(
  "the tops of each slice of the period",
  { skip: withoutDatabase },
  () => {
    const { AlbumModel, ArtistModel, InfosModel, TrackModel, Types } =
      queries ?? {};
    const { getMostListenedArtist, getMostListenedSongs } = queries ?? {};

    before(async () => {
      await ArtistModel.insertMany(
        ["singer", "rapper", "another-singer"].map((id) => ({
          id,
          name: id,
          images: [],
          genres: [],
        })),
      );
      await AlbumModel.insertMany([
        { id: "first-album", name: "First", artists: ["singer"], images: [] },
        { id: "second-album", name: "Second", artists: ["another-singer"] },
      ]);
      await TrackModel.insertMany(
        Object.entries(songs).map(([id, song]) => ({
          id,
          name: id,
          duration_ms: 180_000,
          ...song,
        })),
      );
    });

    // An account that listened to these songs, each at noon (UTC) of its day,
    // "YYYY-MM-DD", for as long as it says or 3 minutes.
    async function accountListening(listens, settings = {}) {
      const account = {
        _id: new Types.ObjectId(),
        settings: {
          nbElements: 10,
          metricUsed: "number",
          timezone: "Europe/Paris",
          blacklistedArtists: [],
          ...settings,
        },
      };
      await InfosModel.insertMany(
        listens.map(([name, day, durationMs = 180_000]) => ({
          owner: account._id,
          id: name,
          albumId: songs[name].album,
          primaryArtistId: songs[name].artists[0],
          artistIds: songs[name].artists,
          durationMs,
          played_at: new Date(`${day}T12:00:00Z`),
        })),
      );
      return account;
    }

    it("ranks the songs of each month by their listens, then by id", async () => {
      const account = await accountListening([
        ["solo", "2026-06-01"],
        ["encore", "2026-06-02"],
        ["solo", "2026-06-03"],
        ["duet", "2026-06-04"],
        ["encore", "2026-06-05"],
        ["solo", "2026-06-06"],
        ["duet", "2026-06-07"],
        ["featuring", "2026-07-01"],
      ]);

      const tops = await getMostListenedSongs(account, start, end, "month");

      assert.deepEqual(idsOf(tops, "tracks"), [
        {
          _id: { year: 2026, month: 6 },
          tracks: ["solo", "duet", "encore"],
          counts: [3, 2, 2],
        },
        { _id: { year: 2026, month: 7 }, tracks: ["featuring"], counts: [1] },
      ]);
    });

    it("keeps in each slice as many songs as the account asks for", async () => {
      const account = await accountListening(
        [
          ["solo", "2026-06-01"],
          ["solo", "2026-06-02"],
          ["duet", "2026-06-03"],
          ["encore", "2026-06-04"],
        ],
        { nbElements: 2 },
      );

      const tops = await getMostListenedSongs(account, start, end, "month");

      assert.deepEqual(idsOf(tops, "tracks"), [
        {
          _id: { year: 2026, month: 6 },
          tracks: ["solo", "duet"],
          counts: [2, 1],
        },
      ]);
    });

    it("gives each song of a slice its album", async () => {
      const account = await accountListening([
        ["featuring", "2026-06-01"],
        ["featuring", "2026-06-02"],
        ["solo", "2026-06-03"],
      ]);

      const [{ tracks }] = await getMostListenedSongs(
        account,
        start,
        end,
        "month",
      );

      assert.deepEqual(
        tracks.map(({ id, album }) => [id, album.name]),
        [
          ["featuring", "Second"],
          ["solo", "First"],
        ],
      );
    });

    it("counts the listens of the songs, even for an account that ranks by duration", async () => {
      const account = await accountListening(
        [
          ["solo", "2026-06-01", 60_000],
          ["solo", "2026-06-02", 60_000],
          ["encore", "2026-06-03", 600_000],
        ],
        { metricUsed: "duration" },
      );

      const tops = await getMostListenedSongs(account, start, end, "month");

      assert.deepEqual(idsOf(tops, "tracks"), [
        {
          _id: { year: 2026, month: 6 },
          tracks: ["solo", "encore"],
          counts: [2, 1],
        },
      ]);
    });

    it("leaves the unidentified local files out of the songs", async () => {
      const account = await accountListening([
        [UNIDENTIFIED, "2026-06-01"],
        [UNIDENTIFIED, "2026-06-02"],
        ["solo", "2026-06-03"],
      ]);

      const tops = await getMostListenedSongs(account, start, end, "month");

      assert.deepEqual(idsOf(tops, "tracks"), [
        { _id: { year: 2026, month: 6 }, tracks: ["solo"], counts: [1] },
      ]);
    });

    it("holds the whole period in a single slice when it is not split", async () => {
      const account = await accountListening([
        ["solo", "2026-06-01"],
        ["duet", "2026-08-01"],
        ["solo", "2026-10-01"],
      ]);

      const tops = await getMostListenedSongs(account, start, end, "all");

      assert.deepEqual(idsOf(tops, "tracks"), [
        { _id: null, tracks: ["solo", "duet"], counts: [2, 1] },
      ]);
    });

    it("ranks in each month every credited artist, featured ones included", async () => {
      const account = await accountListening([
        ["duet", "2026-06-01"],
        ["solo", "2026-06-02"],
        ["featuring", "2026-06-03"],
        ["encore", "2026-07-01"],
      ]);

      const tops = await getMostListenedArtist(account, start, end, "month");

      assert.deepEqual(idsOf(tops, "artists"), [
        {
          _id: { year: 2026, month: 6 },
          artists: ["rapper", "singer", "another-singer"],
          counts: [2, 2, 1],
        },
        { _id: { year: 2026, month: 7 }, artists: ["rapper"], counts: [1] },
      ]);
    });

    it("keeps in each slice as many artists as the account asks for", async () => {
      const account = await accountListening(
        [
          ["duet", "2026-06-01"],
          ["solo", "2026-06-02"],
          ["featuring", "2026-06-03"],
        ],
        { nbElements: 1 },
      );

      const tops = await getMostListenedArtist(account, start, end, "month");

      assert.deepEqual(idsOf(tops, "artists"), [
        { _id: { year: 2026, month: 6 }, artists: ["rapper"], counts: [2] },
      ]);
    });

    it("leaves the blacklisted artists out of the artists, even featured", async () => {
      const account = await accountListening(
        [
          ["duet", "2026-06-01"],
          ["solo", "2026-06-02"],
          ["featuring", "2026-06-03"],
        ],
        { blacklistedArtists: ["rapper"] },
      );

      const tops = await getMostListenedArtist(account, start, end, "month");

      assert.deepEqual(idsOf(tops, "artists"), [
        {
          _id: { year: 2026, month: 6 },
          artists: ["singer", "another-singer"],
          counts: [2, 1],
        },
      ]);
    });

    it("sums the durations of the artists for an account that ranks by duration", async () => {
      const account = await accountListening(
        [
          ["solo", "2026-06-01", 100_000],
          ["solo", "2026-06-02", 100_000],
          ["encore", "2026-06-03", 300_000],
        ],
        { metricUsed: "duration" },
      );

      const tops = await getMostListenedArtist(account, start, end, "month");

      assert.deepEqual(idsOf(tops, "artists"), [
        {
          _id: { year: 2026, month: 6 },
          artists: ["rapper", "singer"],
          counts: [300_000, 200_000],
        },
      ]);
    });

    it("leaves the unidentified local files out of the artists", async () => {
      const account = await accountListening([
        [UNIDENTIFIED, "2026-06-01"],
        [UNIDENTIFIED, "2026-06-02"],
        ["solo", "2026-06-03"],
      ]);

      const tops = await getMostListenedArtist(account, start, end, "month");

      assert.deepEqual(idsOf(tops, "artists"), [
        { _id: { year: 2026, month: 6 }, artists: ["singer"], counts: [1] },
      ]);
    });
  },
);
