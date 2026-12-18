import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

describe("the artists an account blacklists", { skip: withoutDatabase }, () => {
  const {
    InfosModel,
    TrackModel,
    Types,
    UserModel,
    createPrivateData,
    getPrivateData,
    markListensOfBlacklistedArtists,
  } = queries ?? {};

  // The song of the singer, and the rapper's duet with them, merged into it:
  // the listens of the duet count under the song, credited to the duet's
  // artists.
  before(async () => {
    await createPrivateData();
    await TrackModel.insertMany([
      {
        id: "song",
        name: "song",
        album: "album",
        artists: ["singer"],
        duration_ms: 180_000,
      },
      {
        id: "duet",
        name: "song",
        album: "duets",
        artists: ["rapper", "singer"],
        duration_ms: 180_000,
        mergedInto: "song",
      },
    ]);
  });

  // A listen of the song, or of the duet, at this time, kept from the
  // statistics for these reasons.
  const song = (playedAt, blacklistedBy) => ({
    id: "song",
    albumId: "album",
    primaryArtistId: "singer",
    artistIds: ["singer"],
    durationMs: 180_000,
    played_at: new Date(playedAt),
    ...(blacklistedBy && { blacklistedBy }),
  });
  const duet = (playedAt, blacklistedBy) => ({
    ...song(playedAt, blacklistedBy),
    albumId: "duets",
    primaryArtistId: "rapper",
    artistIds: ["rapper", "singer"],
  });

  // An account that played these listens, the song at noon and the duet at
  // 1 pm unless told otherwise, and its cookie.
  const newAccount = async (
    listens = [song("2026-03-01T12:00:00Z"), duet("2026-03-01T13:00:00Z")],
    blacklistedArtists = [],
  ) => {
    const { jwtPrivateKey } = await getPrivateData();
    const user = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default", blacklistedArtists },
    });
    await InfosModel.create(
      listens.map((listen) => ({ ...listen, owner: user._id })),
    );
    return {
      cookie: `token=${jwt.sign({ userId: user._id.toString() }, jwtPrivateKey)}`,
    };
  };

  const post = async (account, path) => {
    const response = await fetch(`${url}${path}`, {
      method: "POST",
      headers: { cookie: account.cookie },
      signal: AbortSignal.timeout(3000),
    });
    assert.equal(response.status, 204);
  };

  // The times of the listens the history of the account shows.
  const historyOf = async (account) => {
    const response = await fetch(
      `${url}/spotify/gethistory?number=20&offset=0`,
      {
        headers: { cookie: account.cookie },
        signal: AbortSignal.timeout(3000),
      },
    );
    return (await response.json()).map(({ played_at }) => played_at);
  };

  it("leave out the listens of the versions played whose main artist they are", async () => {
    const account = await newAccount();

    await post(account, "/artist/blacklist/rapper");

    assert.deepEqual(await historyOf(account), ["2026-03-01T12:00:00.000Z"]);
  });

  it("keep the listens of a merged version they are only featured on", async () => {
    const account = await newAccount();

    await post(account, "/artist/blacklist/singer");

    assert.deepEqual(await historyOf(account), ["2026-03-01T13:00:00.000Z"]);
  });

  it("count again once they leave the blacklist", async () => {
    const account = await newAccount();

    await post(account, "/artist/blacklist/rapper");
    await post(account, "/artist/unblacklist/rapper");

    assert.deepEqual(await historyOf(account), [
      "2026-03-01T13:00:00.000Z",
      "2026-03-01T12:00:00.000Z",
    ]);
  });

  it("are marked again on the listens stored before, by the versions played", async () => {
    const account = await newAccount(
      [
        // Marked by the primary version of the song, whose singer is not
        // blacklisted
        song("2026-03-01T12:00:00Z", ["artist"]),
        // Imported without the mark of its blacklisted rapper
        duet("2026-03-01T13:00:00Z"),
        // Left without a reason
        song("2026-03-01T14:00:00Z", []),
        // Removed
        song("2026-03-01T15:00:00Z", ["listen"]),
      ],
      ["rapper"],
    );

    await markListensOfBlacklistedArtists();

    assert.deepEqual(await historyOf(account), [
      "2026-03-01T14:00:00.000Z",
      "2026-03-01T12:00:00.000Z",
    ]);
  });
});
