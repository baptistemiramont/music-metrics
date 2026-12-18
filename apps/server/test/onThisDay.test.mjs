import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

const MINUTE = 60_000;
// 19 December 2026, 11:00 in Paris
const NOW = new Date("2026-12-19T10:00:00Z");

// The songs, their albums and their artists, each named after its song
async function catalog(songs) {
  const { AlbumModel, ArtistModel, TrackModel } = queries;
  await ArtistModel.insertMany(
    songs.map((song) => ({ id: `${song}-artist`, name: song, images: [] })),
  );
  await AlbumModel.insertMany(
    songs.map((song) => ({
      id: `${song}-album`,
      name: song,
      artists: [`${song}-artist`],
      images: [],
    })),
  );
  await TrackModel.insertMany(
    songs.map((song) => ({
      id: song,
      name: song,
      duration_ms: 3 * MINUTE,
      album: `${song}-album`,
      artists: [`${song}-artist`],
    })),
  );
}

// An account in Paris that played these listens: the song, the instant and
// the time played, 3 minutes unless told otherwise. A listen can be removed
// or by a blacklisted artist.
async function accountListening(plays, { metricUsed = "number" } = {}) {
  const { InfosModel, Types } = queries;
  const account = {
    _id: new Types.ObjectId(),
    settings: { metricUsed, timezone: "Europe/Paris" },
  };
  await InfosModel.insertMany(
    plays.map(({ song, at, ms = 3 * MINUTE, left }) => ({
      owner: account._id,
      id: song,
      albumId: `${song}-album`,
      primaryArtistId: `${song}-artist`,
      artistIds: [`${song}-artist`],
      durationMs: ms,
      played_at: new Date(at),
      ...(left && { blacklistedBy: [left] }),
    })),
  );
  return account;
}

// Each year as the page shows it: its day, the listens of the day, and its
// song with the listens it got that day
const shown = ({ years }) =>
  years.map(({ day, listens, song }) => ({
    day,
    listens,
    song: song.id,
    songListens: song.listens,
  }));

describe("on this day", { skip: withoutDatabase }, () => {
  const { getOnThisDay } = queries ?? {};

  it("shows each earlier year with a listen on today's date, the latest first, with its song listened the most that day", async () => {
    await catalog(["first-song", "second-song", "older-song", "other-day"]);
    const account = await accountListening([
      { song: "first-song", at: "2025-12-19T08:00:00Z" },
      { song: "second-song", at: "2025-12-19T09:00:00Z" },
      { song: "first-song", at: "2025-12-19T20:00:00Z" },
      { song: "older-song", at: "2023-12-19T12:00:00Z" },
      { song: "other-day", at: "2024-12-18T12:00:00Z" },
      { song: "other-day", at: "2025-12-20T12:00:00Z" },
      // Today, earlier this morning
      { song: "other-day", at: "2026-12-19T08:00:00Z" },
    ]);

    const onThisDay = await getOnThisDay(account, NOW);

    assert.equal(onThisDay.today, "2026-12-19");
    assert.deepEqual(shown(onThisDay), [
      { day: "2025-12-19", listens: 3, song: "first-song", songListens: 2 },
      { day: "2023-12-19", listens: 1, song: "older-song", songListens: 1 },
    ]);
  });

  it("dates a listen in the time zone of the statistics", async () => {
    await catalog(["after-midnight", "before-midnight"]);
    const account = await accountListening([
      // 19 December, 00:30 in Paris
      { song: "after-midnight", at: "2024-12-18T23:30:00Z" },
      // 20 December, 00:30 in Paris
      { song: "before-midnight", at: "2022-12-19T23:30:00Z" },
    ]);

    const onThisDay = await getOnThisDay(account, NOW);

    assert.deepEqual(shown(onThisDay), [
      { day: "2024-12-19", listens: 1, song: "after-midnight", songListens: 1 },
    ]);
  });

  it("picks the song as the account measures its listening, the one heard first that day when they tie", async () => {
    await catalog(["often", "long", "heard-later", "heard-first"]);
    const byTime = await accountListening(
      [
        { song: "often", at: "2025-12-19T08:00:00Z", ms: MINUTE },
        { song: "often", at: "2025-12-19T09:00:00Z", ms: MINUTE },
        { song: "long", at: "2025-12-19T10:00:00Z", ms: 5 * MINUTE },
      ],
      { metricUsed: "duration" },
    );
    const byListens = await accountListening([
      { song: "heard-later", at: "2025-12-19T15:00:00Z" },
      { song: "heard-first", at: "2025-12-19T08:00:00Z" },
    ]);

    const [timeOfDay] = shown(await getOnThisDay(byTime, NOW));
    const [listensOfDay] = shown(await getOnThisDay(byListens, NOW));

    assert.equal(timeOfDay.song, "long");
    assert.equal(listensOfDay.song, "heard-first");
  });

  it("leaves out the removed listens and those of blacklisted artists, and never shows an unidentified local file", async () => {
    await catalog(["kept", "removed", "blacklisted"]);
    const account = await accountListening([
      { song: "kept", at: "2025-12-19T08:00:00Z" },
      { song: "removed", at: "2025-12-19T09:00:00Z", left: "listen" },
      { song: "removed", at: "2025-12-19T10:00:00Z", left: "listen" },
      { song: "blacklisted", at: "2025-12-19T11:00:00Z", left: "artist" },
      { song: "blacklisted", at: "2025-12-19T12:00:00Z", left: "artist" },
      { song: "local-unidentified", at: "2025-12-19T13:00:00Z" },
      { song: "local-unidentified", at: "2025-12-19T14:00:00Z" },
      // A day of unidentified local files only
      { song: "local-unidentified", at: "2024-12-19T13:00:00Z" },
    ]);

    const onThisDay = await getOnThisDay(account, NOW);

    assert.deepEqual(shown(onThisDay), [
      { day: "2025-12-19", listens: 3, song: "kept", songListens: 1 },
    ]);
  });

  it("brings a 29 February back only on a 29 February", async () => {
    await catalog(["leap-day", "day-before"]);
    const account = await accountListening([
      { song: "leap-day", at: "2024-02-29T12:00:00Z" },
      { song: "day-before", at: "2024-02-28T12:00:00Z" },
    ]);

    const onLeapDay = await getOnThisDay(
      account,
      new Date("2028-02-29T12:00:00Z"),
    );
    const onLastDayOfFebruary = await getOnThisDay(
      account,
      new Date("2027-02-28T12:00:00Z"),
    );

    assert.deepEqual(
      shown(onLeapDay).map(({ song }) => song),
      ["leap-day"],
    );
    assert.deepEqual(
      shown(onLastDayOfFebruary).map(({ song }) => song),
      ["day-before"],
    );
  });
});
