import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import jwt from "jsonwebtoken";

import { recapYearOf } from "../src/tools/recapYear.ts";
import { importQueries, withoutDatabase } from "./database.mjs";
import { serve } from "./server.mjs";

const queries = await importQueries();
const { url } = queries ? await serve(queries.app) : {};

// A recap year over, whose recap opens whatever the day the tests run, and a
// period in it.
const year = recapYearOf(new Date(), "Europe/Paris") - 1;
const start = new Date(`${year}-01-01T00:00:00Z`);
const end = new Date(`${year}-06-01T00:00:00Z`);
const at = (time) => new Date(`${year}-03-02T${time}Z`);

// A pop song played twice in the morning, and a rock song with a guest played
// once in the evening: the listen each test removes.
const versions = {
  "pop-song": {
    album: "pop-album",
    artists: ["pop-singer"],
    playedAt: [at("09:00:00"), at("09:03:30")],
  },
  "rock-song": {
    album: "rock-album",
    artists: ["rock-band", "guest-singer"],
    playedAt: [at("21:00:00")],
  },
};
// Each album by the main artist of its song, released on its date.
const albums = {
  "pop-album": { artists: ["pop-singer"], release_date: "2020-05-01" },
  "rock-album": { artists: ["rock-band"], release_date: "1994-03-01" },
};
const genres = { "pop-singer": ["pop"], "rock-band": ["rock"] };

describe("the listens an account removes", { skip: withoutDatabase }, () => {
  const {
    AlbumModel,
    ArtistModel,
    InfosModel,
    TrackModel,
    Types,
    UserModel,
    createPrivateData,
    getPrivateData,
    GlobalPreferencesModel,
    Database,
    correctListen,
    creditListensOf,
  } = queries ?? {};

  // The ids the answers carry that differ from an account to another: the
  // accounts and their listens, named the same for all of them.
  const labels = new Map();
  const label = (value) => labels.get(value) ?? value;
  const normalized = (value) => {
    if (Array.isArray(value)) {
      return value.map(normalized);
    }
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value)
          .filter(([key]) => key !== "generatedAt")
          .map(([key, inner]) => [
            [...labels].reduce((k, [id, name]) => k.replace(id, name), key),
            normalized(inner),
          ]),
      );
    }
    return label(value);
  };

  const answer = async (account, path, init = {}) => {
    const response = await fetch(`${url}${path}`, {
      ...init,
      headers: {
        ...(account ? { cookie: account.cookie } : {}),
        ...(init.body ? { "content-type": "application/json" } : {}),
      },
      signal: AbortSignal.timeout(3000),
    });
    const text = await response.text();
    return {
      status: response.status,
      body: text ? normalized(JSON.parse(text)) : null,
    };
  };

  const post = (account, path, body) =>
    answer(account, path, {
      method: "POST",
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

  // An account in Paris that played the listens of these versions, or all of
  // them, and its cookie once logged in. Its listens by version.
  const newAccount = async (
    played = Object.keys(versions),
    name = "account",
  ) => {
    const { jwtPrivateKey } = await getPrivateData();
    const user = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      publicToken: new Types.ObjectId().toString(),
      firstListenedAt: at("09:00:00"),
      settings: { dateFormat: "default", timezone: "Europe/Paris" },
    });
    labels.set(user._id.toString(), name);
    const listens = await InfosModel.create(
      played.flatMap((id) =>
        versions[id].playedAt.map((played_at) => ({
          owner: user._id,
          id,
          albumId: versions[id].album,
          primaryArtistId: versions[id].artists[0],
          artistIds: versions[id].artists,
          durationMs: 180_000,
          played_at,
        })),
      ),
    );
    for (const listen of listens) {
      labels.set(
        listen._id.toString(),
        `listen of ${listen.played_at.toISOString()}`,
      );
    }
    return {
      id: user._id.toString(),
      publicToken: user.publicToken,
      cookie: `token=${jwt.sign({ userId: user._id.toString() }, jwtPrivateKey)}`,
      listens: Object.fromEntries(
        played.map((id) => [
          id,
          listens
            .filter((listen) => listen.id === id)
            .map((listen) => listen._id.toString()),
        ]),
      ),
    };
  };

  before(async () => {
    await createPrivateData();
    await GlobalPreferencesModel.create({ allowAffinity: true });
    const credited = Object.values(versions).flatMap(({ artists }) => artists);
    await ArtistModel.insertMany(
      credited.map((id) => ({
        id,
        name: id,
        images: [],
        genres: genres[id] ?? [],
      })),
    );
    await AlbumModel.insertMany(
      Object.entries(albums).map(([id, album]) => ({
        id,
        name: id,
        images: [],
        ...album,
      })),
    );
    await TrackModel.insertMany(
      Object.entries(versions).map(([id, { album, artists }]) => ({
        id,
        name: id,
        album,
        artists,
        duration_ms: 180_000,
      })),
    );
  });

  // Every page that reads the listens, for the period and for the rock song,
  // its album and its band.
  const pages = (other) => {
    const period = `start=${start.toISOString()}&end=${end.toISOString()}`;
    const affinity = `${period}&timeSplit=all&mode=average&otherIds[]=${other.id}`;
    return [
      "/spotify/gethistory?number=20&offset=0",
      `/spotify/gethistory?number=20&offset=0&${period}`,
      `/spotify/listened_to?${period}`,
      ...[
        "most_listened",
        "most_listened_artist",
        "songs_per",
        "time_per",
        "album_date_ratio",
        "feat_ratio",
        "different_artists_per",
        "taste/release_years_per",
      ].map((path) => `/spotify/${path}?${period}&timeSplit=day`),
      `/spotify/time_per_hour_of_day?${period}`,
      ...["songs", "artists", "albums"].flatMap((items) => [
        `/spotify/top/${items}?${period}&nb=10`,
        `/spotify/top/hour-repartition/${items}?${period}`,
        `/spotify/collaborative/top/${items}?${affinity}`,
      ]),
      `/spotify/top/genres?${period}`,
      `/spotify/top/sessions?${period}`,
      `/spotify/taste/genres?${period}&nb=10`,
      `/spotify/recap?year=${year}`,
      "/track/rock-song/stats",
      "/track/rock-song/rank",
      "/track/rock-song/timeline",
      "/track/rock-song/listens?number=20&offset=0",
      "/album/rock-album/stats",
      "/album/rock-album/rank",
      "/album/rock-album/timeline",
      "/album/rock-album/listens?number=20&offset=0",
      "/artist/rock-band/stats",
      "/artist/rock-band/rank",
      "/artist/rock-band/timeline",
      "/artist/rock-band/listens?number=20&offset=0",
      "/artist/rock-band/songs",
      "/artist/rock-band/albums",
    ];
  };

  // The answer of each page to the account, its recap counted again first.
  const pagesOf = async (account, other) => {
    await post(account, `/spotify/recap/${year}/generate`);
    const answers = {};
    for (const path of pages(other)) {
      answers[path] = await answer(account, path);
    }
    return answers;
  };

  it("count nowhere, like a listen never stored, until restored", async () => {
    const other = await newAccount(undefined, "other account");
    const full = await newAccount();
    const kept = await newAccount(["pop-song"]);
    const account = await newAccount();
    const fullPages = await pagesOf(full, other);
    const keptPages = await pagesOf(kept, other);
    for (const path of pages(other)) {
      // Or the page would not tell a removed listen from a counted one
      assert.notDeepEqual(fullPages[path], keptPages[path], path);
    }

    const removed = await post(account, "/spotify/listens/remove", {
      ids: account.listens["rock-song"],
    });

    assert.equal(removed.status, 204);
    const removedPages = await pagesOf(account, other);
    for (const path of pages(other)) {
      assert.deepEqual(removedPages[path], keptPages[path], path);
    }

    const restored = await post(account, "/spotify/listens/restore", {
      ids: account.listens["rock-song"],
    });

    assert.equal(restored.status, 204);
    const restoredPages = await pagesOf(account, other);
    for (const path of pages(other)) {
      assert.deepEqual(restoredPages[path], fullPages[path], path);
    }
  });

  const removedOf = async (account) => ({
    listens: (
      await answer(account, "/spotify/removed-listens?number=20&offset=0")
    ).body.map(({ played_at, track }) => ({ played_at, song: track.name })),
    count: (await answer(account, "/spotify/removed-listens/count")).body,
  });

  it("are listed the latest first and counted, for the account that removed them", async () => {
    const account = await newAccount();
    const other = await newAccount();
    await post(other, "/spotify/listens/remove", {
      ids: other.listens["pop-song"],
    });

    await post(account, "/spotify/listens/remove", {
      ids: [...account.listens["pop-song"], ...account.listens["rock-song"]],
    });

    assert.deepEqual(await removedOf(account), {
      listens: [
        { played_at: at("21:00:00").toISOString(), song: "rock-song" },
        { played_at: at("09:03:30").toISOString(), song: "pop-song" },
        { played_at: at("09:00:00").toISOString(), song: "pop-song" },
      ],
      count: { count: 3 },
    });
  });

  it("are restored all at once", async () => {
    const account = await newAccount();
    await post(account, "/spotify/listens/remove", {
      ids: [...account.listens["pop-song"], ...account.listens["rock-song"]],
    });

    const restored = await post(account, "/spotify/listens/restore-all");

    assert.equal(restored.status, 204);
    assert.deepEqual(await removedOf(account), {
      listens: [],
      count: { count: 0 },
    });
  });

  it("are only the listens of the account", async () => {
    const account = await newAccount();
    const other = await newAccount();

    await post(account, "/spotify/listens/remove", {
      ids: other.listens["rock-song"],
    });
    await post(other, "/spotify/listens/remove", {
      ids: other.listens["rock-song"],
    });
    await post(account, "/spotify/listens/restore", {
      ids: other.listens["rock-song"],
    });

    assert.deepEqual((await removedOf(account)).count, { count: 0 });
    assert.deepEqual((await removedOf(other)).count, { count: 1 });
  });

  it("stay removed when their artist leaves the blacklist", async () => {
    const account = await newAccount();
    await post(account, "/spotify/listens/remove", {
      ids: account.listens["rock-song"],
    });

    await post(account, "/artist/blacklist/rock-band");
    await post(account, "/artist/unblacklist/rock-band");

    assert.deepEqual((await removedOf(account)).count, { count: 1 });
  });

  it("stay removed when the local file they are of is credited again", async () => {
    const account = await newAccount(["rock-song"]);
    const [removed] = account.listens["rock-song"];
    await post(account, "/spotify/listens/remove", { ids: [removed] });
    await post(account, "/artist/blacklist/cover-singer");
    const credits = { albumId: "rock-album", artistIds: ["rock-band"] };
    const reasons = async () =>
      (await InfosModel.findById(removed)).blacklistedBy?.toSorted();

    await creditListensOf(account.id, "rock-song", {
      ...credits,
      artistIds: ["cover-singer", "rock-band"],
    });
    assert.deepEqual(await reasons(), ["artist", "listen"]);

    await creditListensOf(account.id, "rock-song", credits);
    assert.deepEqual(await reasons(), ["listen"]);

    await correctListen(account.id, new Types.ObjectId(removed), {
      ...credits,
      id: "rock-song",
      durationMs: 180_000,
      played_at: at("21:00:00"),
    });
    assert.deepEqual(await reasons(), ["listen"]);
  });

  it("are left alone by the deletion of duplicates at startup", async () => {
    const account = await newAccount(["rock-song"]);
    const [removed] = account.listens["rock-song"];
    // The same play stored twice, the first copy removed by the account
    await InfosModel.create({
      ...(await InfosModel.findById(removed).lean()),
      _id: undefined,
      played_at: at("21:00:10"),
    });
    await post(account, "/spotify/listens/remove", { ids: [removed] });

    await Database.deletePossibleDuplicates();

    const history = await answer(
      account,
      "/spotify/gethistory?number=20&offset=0",
    );
    assert.deepEqual(
      history.body.map(({ played_at }) => played_at),
      [at("21:00:10").toISOString()],
    );
    assert.deepEqual((await removedOf(account)).count, { count: 1 });
  });

  it("are refused to a public link", async () => {
    const account = await newAccount();
    const token = `token=${account.publicToken}`;
    const body = { ids: account.listens["rock-song"] };

    const answers = await Promise.all([
      answer(undefined, `/spotify/removed-listens?number=20&offset=0&${token}`),
      answer(undefined, `/spotify/removed-listens/count?${token}`),
      post(undefined, `/spotify/listens/remove?${token}`, body),
      post(undefined, `/spotify/listens/restore?${token}`, body),
      post(undefined, `/spotify/listens/restore-all?${token}`),
    ]);

    assert.deepEqual(
      answers.map(({ status }) => status),
      [401, 401, 401, 401, 401],
    );
    assert.deepEqual((await removedOf(account)).count, { count: 0 });
  });

  it("are named by the ids of listens, 1000 at most", async () => {
    const account = await newAccount();
    const id = account.listens["rock-song"][0];

    const answers = await Promise.all(
      [[], ["rock-song"], Array(1001).fill(id)].map((ids) =>
        post(account, "/spotify/listens/remove", { ids }),
      ),
    );

    assert.deepEqual(
      answers.map(({ status }) => status),
      [400, 400, 400],
    );
  });
});
