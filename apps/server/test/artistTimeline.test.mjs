import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// The credited artists of each song, in the order Spotify names them.
const songs = {
  duet: ["singer", "rapper"],
  solo: ["singer"],
  featuring: ["another-singer", "rapper"],
  encore: ["rapper"],
};

// A month of listens, "YYYY-MM": one a day from the 1st to the 30th, going
// through the songs in turn.
const everyDayOf = (month, names) =>
  Array.from({ length: 30 }, (_, i) => [
    names[i % names.length],
    `${month}-${String(i + 1).padStart(2, "0")}`,
  ]);

describe("the timeline of an artist", { skip: withoutDatabase }, () => {
  const { InfosModel, Types, getArtistTimeline } = queries ?? {};

  // An account that listened to these songs, each at noon (UTC) of its day,
  // "YYYY-MM-DD".
  async function accountListening(listens, blacklistedArtists = []) {
    const account = {
      _id: new Types.ObjectId(),
      settings: {
        nbElements: 10,
        metricUsed: "number",
        timezone: "Europe/Paris",
        blacklistedArtists,
      },
    };
    await InfosModel.insertMany(
      listens.map(([name, day]) => ({
        owner: account._id,
        id: name,
        albumId: "album",
        primaryArtistId: songs[name][0],
        artistIds: songs[name],
        durationMs: 180_000,
        played_at: new Date(`${day}T12:00:00Z`),
      })),
    );
    return account;
  }

  it("counts in its months the listens where the artist is featured", async () => {
    const account = await accountListening([
      ["featuring", "2026-06-01"],
      ["encore", "2026-06-02"],
      ["featuring", "2026-07-01"],
    ]);

    const { months } = await getArtistTimeline(account, "rapper", new Date());

    assert.deepEqual(months, [
      { _id: { year: 2026, month: 6 }, plays: 2, durationMs: 360_000 },
      { _id: { year: 2026, month: 7 }, plays: 1, durationMs: 180_000 },
    ]);
  });

  it("sets each month against all the listening of the whole month", async () => {
    const account = await accountListening([
      ["solo", "2026-05-31"],
      ["solo", "2026-06-01"],
      ["featuring", "2026-06-02"],
      ["solo", "2026-06-30"],
      ["solo", "2026-07-01"],
    ]);

    const { overall } = await getArtistTimeline(account, "rapper", new Date());

    assert.deepEqual(overall.months, [
      { _id: { year: 2026, month: 6 }, plays: 3, durationMs: 540_000 },
    ]);
  });

  it("gives an era to an artist who led 3 months, featured included", async () => {
    // Each month, rapper is on all 30 listens, singer and another-singer on 15
    const account = await accountListening(
      ["2026-04", "2026-05", "2026-06"].flatMap((month) =>
        everyDayOf(month, ["duet", "featuring"]),
      ),
    );

    const { eras } = await getArtistTimeline(account, "rapper", new Date());

    assert.deepEqual(eras, [
      { from: "2026-04", to: "2026-06", plays: 90, total: 90 },
    ]);
  });

  it("never gives an era to a blacklisted artist, whose listens still count", async () => {
    // Each month, rapper is on all 30 listens, singer on 20, another-singer
    // on 10: with rapper blacklisted, singer leads.
    const account = await accountListening(
      ["2026-04", "2026-05", "2026-06"].flatMap((month) =>
        everyDayOf(month, ["duet", "duet", "featuring"]),
      ),
      ["rapper"],
    );

    const rapper = await getArtistTimeline(account, "rapper", new Date());
    const singer = await getArtistTimeline(account, "singer", new Date());

    assert.deepEqual(rapper.eras, []);
    assert.deepEqual(singer.eras, [
      { from: "2026-04", to: "2026-06", plays: 60, total: 90 },
    ]);
  });

  it("is null for an artist never listened to", async () => {
    const account = await accountListening([["solo", "2026-06-01"]]);

    assert.equal(await getArtistTimeline(account, "rapper", new Date()), null);
  });
});
