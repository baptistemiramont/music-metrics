import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

// A line of the extended streaming history.
const extended = (id, ts, fields = {}) => ({
  ts,
  ms_played: 180_000,
  spotify_track_uri: `spotify:track:${id}`,
  master_metadata_track_name: `Title ${id}`,
  master_metadata_album_artist_name: "Singer",
  master_metadata_album_album_name: "Album",
  ...fields,
});

// A line of the account data.
const account = (trackName, endTime, msPlayed = 180_000) => ({
  endTime,
  artistName: "Singer",
  trackName,
  msPlayed,
});

// A version as Spotify gives it.
const details = (id, fields = {}) => ({
  id,
  name: `Title ${id}`,
  type: "track",
  duration_ms: 200_000,
  album: {
    id: "album-id",
    name: "Album",
    artists: [{ id: "singer-id", name: "Singer" }],
    images: [{ url: "cover" }],
    release_date: "2020-01-01",
  },
  artists: [{ id: "singer-id", name: "Singer" }],
  external_ids: { isrc: `FRXXX${id.padStart(7, "0")}` },
  ...fields,
});

describe("an import of both exports", { skip: withoutDatabase }, () => {
  const { AlbumModel, ArtistModel, InfosModel, TrackModel } = queries ?? {};
  const { Types, UserModel, FullPrivacyImporter } = queries ?? {};
  const { countAwaited, createImporterState } = queries ?? {};
  const { countCompletedListens, createDetailLookups, getReachedAt } =
    queries ?? {};
  const { QuotaExceededError } = queries ?? {};

  const completeDetails = (client) => createDetailLookups().complete(client);
  const { storeDetailsAtHand, storeIterationOfLoop, HttpError, SpotifyAPI } =
    queries ?? {};
  const { getImporterState, correctListen, removeListens } = queries ?? {};

  let directory;
  let user;
  let searched;
  before(async () => {
    directory = await mkdtemp(join(tmpdir(), "music-metrics-at-once-"));
  });
  after(() => rm(directory, { recursive: true }));

  beforeEach(async () => {
    await Promise.all(
      [AlbumModel, ArtistModel, InfosModel, TrackModel].map((model) =>
        model.deleteMany({}),
      ),
    );
    searched = [];
    user = await UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default" },
    });
  });

  // Fails the test that asks Spotify for more than a search.
  const spotify = {
    async search(title) {
      searched.push(title);
      return details(`found-${title}`, { name: title, external_ids: {} });
    },
    async getArtist(id) {
      return { id, name: "Singer", genres: [], images: [] };
    },
  };

  const importFiles = async (...contents) => {
    const files = await Promise.all(
      contents.map(async (content) => {
        const file = join(directory, `${new Types.ObjectId()}.json`);
        await writeFile(file, JSON.stringify(content));
        return file;
      }),
    );
    const importer = new FullPrivacyImporter(user, spotify);
    const inited = await importer.init(null, files);
    const state = await createImporterState(user._id.toString(), {
      type: "full-privacy",
      current: 0,
      total: inited.total,
      metadata: files,
      status: "progress",
    });
    await importer.run(state._id.toString());
    return getImporterState(state._id.toString());
  };

  const listens = () =>
    InfosModel.find({ owner: user._id }).sort({ played_at: 1 }).lean();
  const timesOf = (stored) =>
    stored.map(({ id, played_at: at }) => [id, at.toISOString()]);

  // Answers the versions given, and keeps those asked for.
  const answering = (versions) => {
    const asked = [];
    return {
      asked,
      async getSeveralTracks(ids) {
        asked.push(...ids);
        return ids.map((id) => versions.find((version) => version.id === id));
      },
      async searchTracks() {
        return [];
      },
      async getArtistIfAny(id) {
        asked.push(id);
        return { id, name: id, genres: [], images: [{ url: id }] };
      },
    };
  };

  it("stores the listens with the names of the export, asking Spotify nothing", async () => {
    const state = await importFiles([
      extended("one", "2020-03-01T12:00:10Z"),
      extended("short", "2020-03-01T12:10:00Z", { ms_played: 29_999 }),
    ]);

    const [listen, ...others] = await InfosModel.find({ owner: user._id })
      .populate("track")
      .populate("album")
      .populate("artist");
    assert.equal(others.length, 0);
    assert.equal(listen.track.name, "Title one");
    assert.equal(listen.album.name, "Album");
    assert.equal(listen.artist.name, "Singer");
    assert.deepEqual(searched, []);
    assert.equal(state.current, 2);
  });

  it("adds nothing when the same files are imported again", async () => {
    const files = [
      [extended("one", "2020-03-01T12:00:10Z")],
      [
        extended("one", "2021-03-01T12:00:10Z"),
        extended("one", "2021-03-01T12:04:10Z"),
      ],
    ];
    await importFiles(...files);
    await importFiles(...files);

    assert.equal((await listens()).length, 3);
  });

  it("counts once a play the export lists twice", async () => {
    await importFiles([
      extended("one", "2020-03-01T12:00:10Z"),
      extended("one", "2020-03-01T12:00:10Z", { ms_played: 170_000 }),
    ]);

    assert.equal((await listens()).length, 1);
  });

  it("does not search the plays both exports hold, even renamed", async () => {
    await importFiles(
      [account("Renamed since", "2026-03-01 12:00", 181_234)],
      [extended("one", "2026-03-01T12:00:42Z", { ms_played: 181_234 })],
    );

    assert.deepEqual(searched, []);
    assert.deepEqual(timesOf(await listens()), [
      ["one", "2026-03-01T12:00:42.000Z"],
    ]);
  });

  it("searches the plays only the account data holds", async () => {
    await importFiles(
      [extended("one", "2026-03-01T12:00:42Z")],
      [account("Later", "2026-03-05 12:00")],
      [{ endTime: "2026-03-05 12:00", podcastName: "Talk", msPlayed: 50_000 }],
    );

    assert.deepEqual(searched, ["Later"]);
    assert.equal((await listens()).length, 2);
  });

  // As an import of the account data stored it before, under what its search
  // found.
  const storedToTheMinute = (id) =>
    InfosModel.create({
      owner: user._id,
      id,
      albumId: "other",
      artistIds: ["other"],
      primaryArtistId: "other",
      durationMs: 1,
      played_at: new Date("2026-03-01T12:00:00Z"),
    });

  it("corrects a listen the account data stored under another version", async () => {
    const { _id } = await storedToTheMinute("other");
    await removeListens(user._id.toString(), [_id.toString()]);

    await importFiles([extended("one", "2026-03-01T12:00:42Z")]);

    const [listen, ...others] = await listens();
    assert.equal(others.length, 0);
    assert.deepEqual(listen._id, _id);
    assert.deepEqual(timesOf([listen]), [["one", "2026-03-01T12:00:42.000Z"]]);
    assert.deepEqual(listen.blacklistedBy, ["listen"]);
  });

  it("gives its time to a listen the server recorded minutes after its play", async () => {
    const { _id } = await storedToTheMinute("one");
    await correctListen(user._id.toString(), _id, {
      id: "one",
      albumId: "album-id",
      artistIds: ["singer-id"],
      durationMs: 200_000,
      played_at: new Date("2026-03-01T12:09:10.123Z"),
    });

    const files = [
      [extended("one", "2026-03-01T12:00:42Z")],
      // Under another name: only its minute and its length tell it
      [account("Renamed since", "2026-03-01 12:00")],
    ];
    await importFiles(...files);
    await importFiles(...files);

    assert.deepEqual(searched, []);
    assert.deepEqual(timesOf(await listens()), [
      ["one", "2026-03-01T12:00:42.000Z"],
    ]);
  });

  it("completes the versions listened to last first, then the artists", async () => {
    await importFiles([
      extended("old", "2016-03-01T12:00:00Z"),
      extended("new", "2026-03-01T12:00:00Z"),
      extended("old", "2017-03-01T12:00:00Z"),
      extended("middle", "2020-03-01T12:00:00Z"),
    ]);
    const client = answering(["old", "new", "middle"].map((id) => details(id)));

    await completeDetails(client);
    assert.deepEqual(client.asked, ["new", "middle", "old", "singer-id"]);
    assert.deepEqual(await countAwaited(), { versions: 0, artists: 0 });
    assert.equal(await completeDetails(client), 0);

    const stored = await listens();
    assert.deepEqual(
      new Set(stored.map(({ albumId }) => albumId)),
      new Set(["album-id"]),
    );
    assert.deepEqual(
      new Set(stored.map(({ primaryArtistId }) => primaryArtistId)),
      new Set(["singer-id"]),
    );
    assert.equal(stored[0].durationMs, 200_000);
    assert.deepEqual(await ArtistModel.distinct("id"), ["singer-id"]);
    assert.deepEqual(await AlbumModel.distinct("id"), ["album-id"]);
  });

  it("counts two versions with the same ISRC as one song", async () => {
    await importFiles([
      extended("single", "2026-03-02T12:00:00Z"),
      extended("album", "2026-03-01T12:00:00Z"),
    ]);
    const external_ids = { isrc: "FRABC2000001" };
    await completeDetails(
      answering([
        details("single", { external_ids }),
        details("album", { external_ids }),
      ]),
    );

    assert.deepEqual(
      (await listens()).map(({ id }) => id),
      ["single", "single"],
    );
    // Its files imported again, they are still the same plays.
    await importFiles([
      extended("single", "2026-03-02T12:00:00Z"),
      extended("album", "2026-03-01T12:00:00Z"),
    ]);
    assert.equal((await listens()).length, 2);
  });

  it("keeps the listens of a version Spotify no longer has", async () => {
    await importFiles([
      extended("gone", "2026-03-02T12:00:00Z"),
      extended("one", "2026-03-01T12:00:00Z"),
    ]);
    await completeDetails(answering([details("one")]));

    assert.equal((await countAwaited()).versions, 0);
    const stored = await listens();
    assert.equal(stored.length, 2);
    assert.equal((await TrackModel.findOne({ id: "gone" })).name, "Title gone");
    // Its artist is the one the other version told
    assert.deepEqual(
      stored.map(({ primaryArtistId }) => primaryArtistId),
      ["singer-id", "singer-id"],
    );
  });

  it("tells two artists of the same name apart", async () => {
    await importFiles([
      extended("one", "2026-03-02T12:00:00Z"),
      extended("two", "2026-03-01T12:00:00Z"),
    ]);
    const homonym = { id: "homonym-id", name: "Singer" };
    await completeDetails(
      answering([
        details("one"),
        details("two", {
          artists: [homonym],
          album: { ...details("two").album, id: "theirs", artists: [homonym] },
        }),
      ]),
    );

    assert.deepEqual(
      (await listens()).map(({ primaryArtistId, albumId }) => [
        primaryArtistId,
        albumId,
      ]),
      [
        ["homonym-id", "theirs"],
        ["singer-id", "album-id"],
      ],
    );
  });

  // A listen the server recorded, of a version stored with its ISRC.
  const recorded = async (id, isrc, playedAt) => {
    await TrackModel.create({
      id,
      isrc,
      name: id,
      album: "album-id",
      artists: ["singer-id"],
    });
    await InfosModel.create({
      owner: user._id,
      id,
      albumId: "album-id",
      artistIds: ["singer-id"],
      primaryArtistId: "singer-id",
      durationMs: 200_000,
      played_at: new Date(playedAt),
    });
  };

  it("counts once a play recorded under another version of its song", async () => {
    const isrc = "FRABC2000001";
    await recorded("recorded", isrc, "2026-03-01T12:00:50.123Z");
    await importFiles([
      extended("one", "2026-03-01T12:00:42Z"),
      extended("one", "2026-03-02T12:00:42Z"),
    ]);
    await completeDetails(
      answering([details("one", { external_ids: { isrc } })]),
    );

    assert.deepEqual(timesOf(await listens()), [
      ["recorded", "2026-03-01T12:00:42.000Z"],
      ["recorded", "2026-03-02T12:00:42.000Z"],
    ]);
  });

  it("removes the copy the account data left of a recorded listen", async () => {
    await recorded("one", "FRABC2000001", "2026-03-01T12:00:50.123Z");
    const { _id } = await storedToTheMinute("other");

    await importFiles([extended("one", "2026-03-01T12:00:42Z")]);

    const counted = await InfosModel.find({
      blacklistedBy: { $exists: false },
    });
    assert.deepEqual(timesOf(counted), [["one", "2026-03-01T12:00:42.000Z"]]);
    assert.deepEqual((await InfosModel.findById(_id)).blacklistedBy, [
      "listen",
    ]);
  });

  it("removes the copy of a play the export lists twice, a minute apart", async () => {
    await storedToTheMinute("other");
    const { _id } = await InfosModel.create({
      owner: user._id,
      id: "other",
      albumId: "other",
      artistIds: ["other"],
      primaryArtistId: "other",
      durationMs: 1,
      played_at: new Date("2026-03-01T12:01:00Z"),
    });

    await importFiles([
      extended("one", "2026-03-01T12:00:42Z"),
      extended("one", "2026-03-01T12:01:12Z"),
    ]);

    const counted = await InfosModel.find({
      blacklistedBy: { $exists: false },
    });
    assert.deepEqual(timesOf(counted), [["one", "2026-03-01T12:00:42.000Z"]]);
    assert.deepEqual((await InfosModel.findById(_id)).blacklistedBy, [
      "listen",
    ]);
  });

  it("takes the details of a version played again", async () => {
    await importFiles([extended("one", "2026-03-01T12:00:42Z")]);

    await storeDetailsAtHand([details("one"), details("never imported")]);

    assert.equal((await countAwaited()).versions, 0);
    assert.equal((await listens())[0].albumId, "album-id");
    assert.equal(await TrackModel.countDocuments({}), 1);
  });

  it("counts nowhere the listens of an artist blacklisted under the real id", async () => {
    await importFiles([
      extended("one", "2026-03-01T12:00:42Z"),
      extended("gone", "2026-02-01T12:00:42Z"),
    ]);
    await UserModel.updateOne(
      { _id: user._id },
      { "settings.blacklistedArtists": ["singer-id"] },
    );

    await completeDetails(answering([details("one")]));

    assert.deepEqual(
      (await listens()).map(({ blacklistedBy }) => blacklistedBy),
      [["artist"], ["artist"]],
    );
  });

  it(
    "does not hold the next writes back when a listen cannot be stored",
    { timeout: 5000 },
    async () => {
      const store = (listen) =>
        storeIterationOfLoop(user._id.toString(), 1, [], [], [], [listen]);
      const listen = {
        id: "one",
        albumId: "album-id",
        artistIds: ["singer-id"],
        durationMs: 1,
        played_at: new Date("2026-03-01T12:00:42Z"),
      };

      await assert.rejects(store({ ...listen, played_at: "never" }));
      await store(listen);

      assert.equal((await listens()).length, 1);
    },
  );

  const awaitedOnly = { detailsAwaited: { $exists: true } };

  // Once Spotify held back the tracks asked by id.
  const HELD_UNTIL = new Date("2026-03-02T08:00:00Z");
  const searching = (results) => {
    const client = answering([]);
    const searches = [];
    return {
      ...client,
      searches,
      async getSeveralTracks() {
        client.asked.push("by id");
        throw new QuotaExceededError("tracks", HELD_UNTIL);
      },
      async searchTracks(title, artist) {
        searches.push([title, artist]);
        return results[title] ?? [];
      },
      async getArtistIfAny(id) {
        return { id, name: "Singer", genres: [], images: [] };
      },
    };
  };

  it("searches the versions by name while their ids are held back", async () => {
    await importFiles([
      extended("one", "2026-03-01T12:00:00Z"),
      extended("two", "2025-03-01T12:00:00Z"),
      extended("three", "2024-03-01T12:00:00Z"),
    ]);
    const client = searching({
      // Its results may hold others that are awaited too
      "Title one": [details("other"), details("one"), details("three")],
      // The same title, but not the version played
      "Title two": [details("cover", { name: "Title two" })],
    });
    let now = new Date("2026-03-01T20:00:00Z").getTime();
    const lookups = createDetailLookups(() => now);

    await lookups.complete(client);
    assert.deepEqual(await getReachedAt(), new Date("2025-03-01T12:00:00Z"));
    await lookups.complete(client);
    assert.equal(lookups.getWait("versions"), undefined);
    await lookups.complete(client);

    assert.deepEqual(client.searches, [
      ["Title one", "Singer"],
      ["Title two", "Singer"],
    ]);
    assert.equal(await TrackModel.countDocuments({ id: "cover" }), 0);
    assert.deepEqual(await countAwaited(), { versions: 1, artists: 0 });
    assert.deepEqual(await countCompletedListens(user), {
      total: 3,
      completed: 2,
    });
    assert.deepEqual(await getReachedAt(), new Date("2025-03-01T12:00:00Z"));
    assert.deepEqual(lookups.getWait("versions"), {
      until: HELD_UNTIL,
      reason: "quota",
    });
    const byId = () => client.asked.filter((asked) => asked === "by id").length;
    assert.equal(byId(), 1);

    now = HELD_UNTIL.getTime();
    await lookups.complete(client);
    assert.equal(byId(), 2);
  });

  it("leaves the searches to a running import", async () => {
    await importFiles([extended("one", "2026-03-01T12:00:00Z")]);
    const client = searching({ "Title one": [details("one")] });
    const lookups = createDetailLookups(() => 0);

    await lookups.complete(client, true);
    assert.deepEqual(client.searches, []);
    await lookups.complete(client);
    assert.equal((await countAwaited()).versions, 0);
  });

  it("goes on past a title the search cannot read", async () => {
    await importFiles([
      extended("one", "2026-03-01T12:00:00Z"),
      extended("two", "2025-03-01T12:00:00Z"),
    ]);
    const client = searching({ "Title two": [details("two")] });
    const lookups = createDetailLookups(() => 0);
    const { searchTracks } = client;
    client.searchTracks = async (title, artist) => {
      if (title === "Title one") {
        throw new HttpError({ status: 400, statusText: "", body: "" });
      }
      return searchTracks(title, artist);
    };

    await lookups.complete(client);
    await lookups.complete(client);

    assert.deepEqual(await TrackModel.distinct("id", awaitedOnly), ["one"]);
  });

  it("keeps the versions awaited when Spotify refuses the access", async () => {
    const refused = new SpotifyAPI(user._id.toString(), async () => {
      throw new HttpError({ status: 403, statusText: "", body: "" });
    });
    await importFiles([extended("one", "2026-03-01T12:00:42Z")]);

    assert.equal(await completeDetails(refused), 0);

    assert.equal((await countAwaited()).versions, 1);
  });
});
