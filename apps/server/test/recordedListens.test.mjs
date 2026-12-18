import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

describe("the listens the polling records", { skip: withoutDatabase }, () => {
  const { TrackModel, Types, UserModel, getSongs, storeIterationOfLoop } =
    queries ?? {};

  // A listen of the song, played at this time, credited to these artists.
  const listenOf = (playedAt, artistIds) => ({
    id: "song",
    albumId: "album",
    artistIds,
    durationMs: 180_000,
    played_at: new Date(playedAt),
  });

  before(async () => {
    await TrackModel.create({
      id: "song",
      name: "song",
      album: "album",
      artists: ["singer", "rapper"],
      duration_ms: 180_000,
    });
  });

  it("count nowhere when their main artist is one the account blacklisted", async () => {
    const account = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default", blacklistedArtists: ["singer"] },
    });

    await storeIterationOfLoop(
      account._id.toString(),
      Date.now(),
      [],
      [],
      [],
      [
        listenOf("2026-03-01T12:00:00Z", ["singer", "rapper"]),
        listenOf("2026-03-01T13:00:00Z", ["rapper", "singer"]),
      ],
    );

    const history = await getSongs(account._id.toString(), 0, 20);
    assert.deepEqual(
      history.map(({ played_at }) => played_at.toISOString()),
      ["2026-03-01T13:00:00.000Z"],
    );
  });
});
