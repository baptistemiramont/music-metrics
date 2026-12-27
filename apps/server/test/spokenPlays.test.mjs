import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";

import { importQueries, withoutDatabase } from "./database.mjs";

const queries = await importQueries();

const MINUTE = 60_000;

// A line of the extended streaming history, whatever was played.
const line = (ts, minutes, fields) => ({
  ts,
  ms_played: minutes * MINUTE,
  spotify_track_uri: null,
  master_metadata_track_name: null,
  master_metadata_album_artist_name: null,
  master_metadata_album_album_name: null,
  episode_name: null,
  episode_show_name: null,
  spotify_episode_uri: null,
  audiobook_title: null,
  audiobook_uri: null,
  audiobook_chapter_uri: null,
  audiobook_chapter_title: null,
  ...fields,
});

const episode = (show, name, ts, minutes) =>
  line(ts, minutes, {
    episode_name: name,
    episode_show_name: show,
    spotify_episode_uri: `spotify:episode:${name}`,
  });

const chapter = (book, name, ts, minutes) =>
  line(ts, minutes, {
    audiobook_title: book,
    audiobook_uri: `spotify:show:${book}`,
    audiobook_chapter_uri: `spotify:episode:${name}`,
    audiobook_chapter_title: name,
  });

const song = (id, ts) =>
  line(ts, 3, {
    spotify_track_uri: `spotify:track:${id}`,
    master_metadata_track_name: id,
    master_metadata_album_artist_name: "Singer",
    master_metadata_album_album_name: "Album",
  });

// A line of the podcasts of the account data.
const accountEpisode = (podcastName, episodeName, endTime, minutes) => ({
  endTime,
  podcastName,
  episodeName,
  msPlayed: minutes * MINUTE,
});

const START = new Date("2026-01-01T00:00:00Z");
const END = new Date("2027-01-01T00:00:00Z");

describe("the podcasts and the audiobooks", { skip: withoutDatabase }, () => {
  const { InfosModel, SpokenPlayModel, SpokenTitleModel, UserModel, Types } =
    queries ?? {};
  const { createImporterState, FullPrivacyImporter, PrivacyImporter } =
    queries ?? {};
  const { createDetailLookups, deleteUser, HttpError } = queries ?? {};
  const { getSpokenPlays, getSpokenSummary, getSpokenTitles } = queries ?? {};

  let directory;
  let user;
  before(async () => {
    directory = await mkdtemp(join(tmpdir(), "music-metrics-spoken-"));
  });
  after(() => rm(directory, { recursive: true }));

  const newAccount = () =>
    UserModel.create({
      username: "listener",
      spotifyId: new Types.ObjectId().toString(),
      settings: { dateFormat: "default" },
    });

  beforeEach(async () => {
    await Promise.all(
      [InfosModel, SpokenPlayModel, SpokenTitleModel].map((model) =>
        model.deleteMany({}),
      ),
    );
    user = await newAccount();
  });

  // Spotify gives nothing, whatever an import searches.
  const spotify = {
    async search() {
      return undefined;
    },
    async getArtist() {
      return undefined;
    },
  };

  const importWith = async (Importer, type, contents) => {
    const files = await Promise.all(
      contents.map(async (content) => {
        const file = join(directory, `${new Types.ObjectId()}.json`);
        await writeFile(file, JSON.stringify(content));
        return file;
      }),
    );
    const importer = new Importer(user, spotify);
    const inited = await importer.init(null, files);
    const state = await createImporterState(user._id.toString(), {
      type,
      current: 0,
      total: inited.total,
      metadata: files,
      status: "progress",
    });
    await importer.run(state._id.toString());
  };
  const importExtended = (...contents) =>
    importWith(FullPrivacyImporter, "full-privacy", contents);
  const importAccountData = (...contents) =>
    importWith(PrivacyImporter, "privacy", contents);

  // What the page lists: when each play ended, what of and for how long.
  const playsShown = async (kind = "podcast") =>
    (await getSpokenPlays(user, kind, START, END)).items.map(
      ({ title, part, playedAt, playedMs }) => [
        playedAt.toISOString(),
        title,
        part,
        playedMs / MINUTE,
      ],
    );

  it("imports those of the extended streaming history, apart from the songs", async () => {
    await importExtended([
      song("one", "2026-03-01T10:00:00Z"),
      episode("Talk", "Pilot", "2026-03-01T12:00:10Z", 40),
      chapter("Novel", "Chapter 1", "2026-03-02T12:00:10Z", 20),
      line("2026-03-03T12:00:10Z", 5, {}),
      episode("Talk", "Skipped", "2026-03-04T12:00:10Z", 0.4),
    ]);

    assert.deepEqual(await playsShown("podcast"), [
      ["2026-03-01T12:00:10.000Z", "Talk", "Pilot", 40],
    ]);
    assert.deepEqual(await playsShown("audiobook"), [
      ["2026-03-02T12:00:10.000Z", "Novel", "Chapter 1", 20],
    ]);
    assert.equal(await InfosModel.countDocuments({}), 1);
  });

  it("adds nothing when the same files are imported again", async () => {
    const extended = [
      episode("Talk", "Pilot", "2026-03-01T12:00:10Z", 40),
      episode("Talk", "Pilot", "2026-03-02T12:00:10Z", 10),
    ];
    const account = [accountEpisode("Talk", "Pilot", "2026-03-01 12:00", 40)];
    await importExtended(extended, account);
    await importExtended(extended, account);
    await importAccountData(account);

    assert.equal((await playsShown()).length, 2);
  });

  it("imports the files of the account data, the songs and the others apart", async () => {
    await importAccountData(
      [accountEpisode("Talk", "Pilot", "2026-03-01 12:00", 40)],
      [
        {
          endTime: "2026-03-02 12:00",
          audiobookName: "Novel",
          chapterName: "Chapter 1",
          authorName: "Writer",
          msPlayed: 20 * MINUTE,
        },
      ],
      [{ endTime: "2026-03-02 12:00", another: "kind", msPlayed: MINUTE }],
    );

    assert.deepEqual(await playsShown("podcast"), [
      ["2026-03-01T12:00:00.000Z", "Talk", "Pilot", 40],
    ]);
    assert.deepEqual(await playsShown("audiobook"), [
      ["2026-03-02T12:00:00.000Z", "Novel", "Chapter 1", 20],
    ]);
  });

  it("corrects a play of the account data with the names and the time of the extended history", async () => {
    await importAccountData([
      accountEpisode("Old name", "Pilot", "2026-03-01 12:00", 40),
    ]);
    await importExtended([
      episode("Talk", "Pilot", "2026-03-01T12:00:42Z", 40),
    ]);

    assert.deepEqual(await playsShown(), [
      ["2026-03-01T12:00:42.000Z", "Talk", "Pilot", 40],
    ]);
  });

  it("counts once the plays of an episode that overlap, the longest", async () => {
    await importExtended([
      episode("Talk", "Pilot", "2026-03-01T12:00:10Z", 12),
      episode("Talk", "Pilot", "2026-03-01T12:00:10Z", 42),
      // Resumed, then another one, right after
      episode("Talk", "Pilot", "2026-03-01T12:01:10Z", 1),
      episode("Talk", "Second", "2026-03-01T12:02:10Z", 1),
    ]);

    assert.deepEqual(
      (await playsShown()).map(([, , part, minutes]) => [part, minutes]),
      [
        ["Second", 1],
        ["Pilot", 1],
        ["Pilot", 42],
      ],
    );
  });

  it("keeps an episode resumed within the minute, which the account data does not tell apart", async () => {
    const account = [
      accountEpisode("Talk", "Pilot", "2026-03-01 12:00", 20),
      accountEpisode("Talk", "Pilot", "2026-03-01 12:30", 30.75),
    ];
    const extended = [
      episode("Talk", "Pilot", "2026-03-01T12:00:05Z", 20),
      episode("Talk", "Pilot", "2026-03-01T12:30:55Z", 30.75),
    ];
    const expected = [
      ["2026-03-01T12:30:55.000Z", "Talk", "Pilot", 30.75],
      ["2026-03-01T12:00:05.000Z", "Talk", "Pilot", 20],
    ];

    await importAccountData(account);
    assert.equal((await playsShown()).length, 2);
    await importExtended(extended);
    assert.deepEqual(await playsShown(), expected);
    await importAccountData(account);
    assert.deepEqual(await playsShown(), expected);
  });

  it("keeps the longest of the plays that overlap from one import to the next", async () => {
    const short = episode("Talk", "Pilot", "2026-03-01T12:00:10Z", 12);
    const long = episode("Talk", "Pilot", "2026-03-01T12:00:40Z", 42);
    const expected = [["2026-03-01T12:00:40.000Z", "Talk", "Pilot", 42]];

    await importExtended([short]);
    await importExtended([short, long]);
    assert.deepEqual(await playsShown(), expected);
    await importExtended([short]);
    assert.deepEqual(await playsShown(), expected);
  });

  it("ranks the podcasts of a period by the time played, not by the plays", async () => {
    await importExtended([
      episode("Talk", "Pilot", "2026-03-01T12:00:00Z", 5),
      episode("Talk", "Pilot", "2026-03-02T12:00:00Z", 5),
      episode("Talk", "Second", "2026-03-03T12:00:00Z", 5),
      episode("Stories", "Long", "2026-03-04T12:00:00Z", 60),
      episode("Talk", "Before", "2025-03-04T12:00:00Z", 500),
      episode("Talk", "After", "2027-03-04T12:00:00Z", 500),
      chapter("Novel", "Chapter 1", "2026-03-02T12:00:10Z", 20),
    ]);

    assert.deepEqual(await getSpokenTitles(user, "podcast", START, END, 1), {
      count: 2,
      items: [
        { name: "Stories", images: [], durationMs: 60 * MINUTE, parts: 1 },
      ],
    });
    assert.deepEqual(await getSpokenSummary(user, "podcast", START, END), {
      durationMs: 75 * MINUTE,
      titles: 2,
      parts: 3,
      lastPlayedAt: new Date("2027-03-04T12:00:00Z"),
    });
    const { count, items } = await getSpokenPlays(
      user,
      "podcast",
      START,
      END,
      2,
    );
    assert.deepEqual(
      [count, ...items.map(({ part }) => part)],
      [4, "Long", "Second"],
    );
  });

  it("tells an account without any that nothing was imported", async () => {
    assert.deepEqual(await getSpokenSummary(user, "audiobook", START, END), {
      durationMs: 0,
      titles: 0,
      parts: 0,
      lastPlayedAt: null,
    });
  });

  // Gives the covers it has, and keeps what it was asked for.
  const answering = (covers) => {
    const asked = [];
    const give = async (id) => {
      asked.push(id);
      return covers[id];
    };
    return { asked, getEpisodeCovers: give, getAudiobookCovers: give };
  };
  const coversShown = async (kind) =>
    (await getSpokenTitles(user, kind, START, END)).items.map(
      ({ name, images }) => [name, images.map(({ url }) => url)],
    );

  it("asks Spotify once for each cover, by the episode played last", async () => {
    const files = [
      episode("Talk", "Pilot", "2026-03-01T12:00:00Z", 50),
      episode("Talk", "Second", "2026-03-03T12:00:00Z", 5),
      episode("Gone", "Removed", "2026-03-04T12:00:00Z", 5),
      chapter("Novel", "Chapter 1", "2026-03-02T12:00:10Z", 20),
    ];
    await importExtended(files);
    const client = answering({
      Second: [{ url: "talk-cover", width: 640, height: 640 }],
      Novel: [{ url: "novel-cover", width: 640, height: 640 }],
    });
    const lookups = createDetailLookups();
    while ((await lookups.complete(client)) > 0);
    // Imported again, they are known, even the one Spotify does not have
    await importExtended(files);
    await lookups.complete(client);

    assert.deepEqual(client.asked.sort(), ["Novel", "Removed", "Second"]);
    assert.deepEqual(await coversShown("podcast"), [
      ["Talk", ["talk-cover"]],
      ["Gone", []],
    ]);
    assert.deepEqual(await coversShown("audiobook"), [
      ["Novel", ["novel-cover"]],
    ]);
  });

  it("goes on with the other covers when Spotify refuses one, asked again a day later", async () => {
    await importExtended([
      episode("Refused", "First", "2026-03-04T12:00:00Z", 50),
      episode("Talk", "Pilot", "2026-03-01T12:00:00Z", 5),
      chapter("Novel", "Chapter 1", "2026-03-02T12:00:10Z", 20),
    ]);
    const client = answering({
      First: [{ url: "refused-cover" }],
      Pilot: [{ url: "talk-cover" }],
      Novel: [{ url: "novel-cover" }],
    });
    let refusing = true;
    const { getEpisodeCovers } = client;
    client.getEpisodeCovers = async (id) => {
      const covers = await getEpisodeCovers(id);
      if (refusing && id === "First") {
        throw new HttpError({ status: 403, statusText: "", body: "" });
      }
      return covers;
    };
    let now = new Date("2026-03-05T12:00:00Z").getTime();
    const lookups = createDetailLookups(() => now);
    const completeFor = async (minutes) => {
      for (let i = 0; i < minutes; i += 10) {
        await lookups.complete(client);
        now += 10 * MINUTE;
      }
    };

    await completeFor(60);
    assert.deepEqual(await coversShown("podcast"), [
      ["Refused", []],
      ["Talk", ["talk-cover"]],
    ]);
    assert.deepEqual(await coversShown("audiobook"), [
      ["Novel", ["novel-cover"]],
    ]);
    assert.equal(client.asked.filter((id) => id === "First").length, 1);

    refusing = false;
    await completeFor(24 * 60);
    assert.deepEqual(await coversShown("podcast"), [
      ["Refused", ["refused-cover"]],
      ["Talk", ["talk-cover"]],
    ]);
  });

  it("goes with its account, the covers others play left", async () => {
    const files = [episode("Talk", "Pilot", "2026-03-01T12:00:00Z", 50)];
    const first = user;
    await importExtended(files);
    user = await newAccount();
    await importExtended([
      ...files,
      episode("Stories", "Long", "2026-03-04T12:00:00Z", 60),
    ]);

    await deleteUser(user._id.toString());

    assert.deepEqual(await playsShown(), []);
    assert.deepEqual(await SpokenTitleModel.distinct("name"), ["Talk"]);
    user = first;
    assert.equal((await playsShown()).length, 1);
  });
});
