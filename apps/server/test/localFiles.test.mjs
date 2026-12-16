import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getArtistsOfFile,
  getLocalPlays,
  getLocalPlaysOfExtendedHistory,
  matchStoredPlays,
  readLocalFiles,
  toLocalId,
} from "../src/tools/localFiles.ts";

// A playlist file of the account data, holding the local files of these URIs.
const playlistFile = (...uris) => ({
  playlists: [
    {
      name: "My playlist",
      items: [
        { track: { trackName: "On Spotify" }, localTrack: null },
        ...uris.map((uri) => ({ track: null, localTrack: { uri } })),
      ],
    },
  ],
});

describe("the local files of the playlists", () => {
  it("are read from their URI", () => {
    const file = playlistFile(
      "spotify:local:The+Band:First+%26+Last:Caf%C3%A9+%3A+live:185",
    );

    assert.deepEqual(readLocalFiles([file]), [
      {
        uri: "spotify:local:The+Band:First+%26+Last:Caf%C3%A9+%3A+live:185",
        artist: "The Band",
        album: "First & Last",
        title: "Café : live",
        seconds: 185,
      },
    ]);
  });

  it("are read once, however many playlists hold them", () => {
    const uri = "spotify:local:The+Band:Album:Song:185";

    assert.equal(
      readLocalFiles([playlistFile(uri, uri), playlistFile(uri)]).length,
      1,
    );
  });

  it("are read once, however their playlists write their accents", () => {
    const files = readLocalFiles([
      playlistFile("spotify:local:Ange%CC%80le:Album:Song:185"),
      playlistFile("spotify:local:Ang%C3%A8le:Album:Song:185"),
    ]);

    assert.equal(files.length, 1);
  });

  it("have the accents Spotify writes, whatever the form of theirs", () => {
    const [file] = readLocalFiles([
      playlistFile("spotify:local:Ange%CC%80le:Album:Song:185"),
    ]);

    assert.equal(file.artist, "Angèle");
  });

  it("are left out when their URI cannot be read", () => {
    const file = playlistFile(
      "spotify:local:The+Band:Album::185",
      "spotify:local:The+Band:Album:Song:",
      "spotify:local:%E0%A4%A:Album:Song:185",
      "spotify:track:5eX2gAn9bnCgMdi6aB4kOR",
    );

    assert.deepEqual(readLocalFiles([file]), []);
  });
});

const localFile = (title, seconds) => ({
  uri: `spotify:local:The+Band:Album:${title}:${seconds}`,
  artist: "The Band",
  album: "Album",
  title,
  seconds,
});

const untitled = (endTime, msPlayed) => ({
  endTime,
  artistName: "Unknown Artist",
  trackName: "Unknown Track",
  msPlayed,
});

describe("the plays Spotify leaves untitled", () => {
  const song = localFile("Song", 185);

  it("are of the local file that lasts as long", () => {
    const plays = getLocalPlays(
      [untitled("2026-01-02 10:30", 185_420)],
      [song, localFile("Other", 200)],
    );

    assert.deepEqual(plays, [
      {
        playedAt: new Date("2026-01-02T10:30:00Z"),
        msPlayed: 185_420,
        file: song,
      },
    ]);
  });

  it("stay unidentified when no file lasts as long, or several do", () => {
    const plays = getLocalPlays(
      [
        untitled("2026-01-02 10:30", 90_000),
        untitled("2026-01-02 10:40", 200_010),
      ],
      [song, localFile("Other", 200), localFile("Another", 200)],
    );

    assert.deepEqual(
      plays.map((play) => play.file),
      [undefined, undefined],
    );
  });

  it("count once when two files of the history hold them", () => {
    const line = untitled("2026-01-02 10:30", 185_420);

    assert.equal(getLocalPlays([line, { ...line }], [song]).length, 1);
  });

  it("are not the titled ones, nor those skipped within 30 seconds", () => {
    const plays = getLocalPlays(
      [
        { ...untitled("2026-01-02 10:30", 185_420), trackName: "Song" },
        untitled("2026-01-02 10:40", 29_999),
      ],
      [song],
    );

    assert.deepEqual(plays, []);
  });
});

// A line of the extended streaming history, as Spotify writes every play.
const extendedLine = (ts, msPlayed, uri) => ({
  ts,
  ms_played: msPlayed,
  spotify_track_uri: uri,
  master_metadata_track_name: null,
  master_metadata_album_artist_name: null,
});

describe("the local plays of the extended streaming history", () => {
  it("are of the local file their URI names", () => {
    const uri = "spotify:local:The+Band:Album:Caf%C3%A9:185";

    assert.deepEqual(
      getLocalPlaysOfExtendedHistory([
        extendedLine("2026-01-02T10:30:45Z", 185_420, uri),
      ]),
      [
        {
          playedAt: new Date("2026-01-02T10:30:45Z"),
          msPlayed: 185_420,
          file: {
            uri,
            artist: "The Band",
            album: "Album",
            title: "Café",
            seconds: 185,
          },
        },
      ],
    );
  });

  it("count once when two files of the history hold them", () => {
    const line = extendedLine(
      "2026-01-02T10:30:45Z",
      185_420,
      "spotify:local:The+Band:Album:Song:185",
    );

    assert.equal(getLocalPlaysOfExtendedHistory([line, { ...line }]).length, 1);
  });

  it("stay unidentified when their URI cannot be read", () => {
    const plays = getLocalPlaysOfExtendedHistory([
      extendedLine("2026-01-02T10:30:45Z", 185_420, "spotify:local:::185"),
    ]);

    assert.deepEqual(
      plays.map((play) => play.file),
      [undefined],
    );
  });

  it("are not the tracks of Spotify, the plays without a URI, nor those skipped within 30 seconds", () => {
    const plays = getLocalPlaysOfExtendedHistory([
      extendedLine(
        "2026-01-02T10:30:45Z",
        185_420,
        "spotify:track:5eX2gAn9bnCgMdi6aB4kOR",
      ),
      extendedLine("2026-01-02T10:35:00Z", 185_420, null),
      extendedLine(
        "2026-01-02T10:40:00Z",
        29_999,
        "spotify:local:The+Band:Album:Song:185",
      ),
    ]);

    assert.deepEqual(plays, []);
  });
});

describe("the plays already stored", () => {
  const at = (time) =>
    new Date(`2026-01-02T${time.length > 5 ? time : `${time}:00`}Z`);
  const play = (id, time) => ({ id, playedAt: at(time) });
  const stored = (_id, id, time) => ({ _id, id, played_at: at(time) });

  const song = play("local-song", "10:30");
  const unidentified = play("local-unidentified", "10:30");

  it("are completed with the missing ones", () => {
    const other = play("local-song", "10:40");

    assert.deepEqual(
      matchStoredPlays([song, other], [stored(1, "local-song", "10:30")]),
      { missing: [other], corrections: [] },
    );
  });

  it("are corrected when they were of the wrong track, not counted twice", () => {
    assert.deepEqual(
      matchStoredPlays([song], [stored(1, "homonym", "10:30")]),
      { missing: [], corrections: [{ _id: 1, play: song }] },
    );
    assert.deepEqual(
      matchStoredPlays([unidentified], [stored(1, "homonym", "10:30")]),
      { missing: [], corrections: [{ _id: 1, play: unidentified }] },
    );
  });

  it("are corrected once the playlists identify them", () => {
    assert.deepEqual(
      matchStoredPlays([song], [stored(1, "local-unidentified", "10:30")]),
      { missing: [], corrections: [{ _id: 1, play: song }] },
    );
  });

  it("are corrected when the playlists identify them as another file", () => {
    assert.deepEqual(
      matchStoredPlays([song], [stored(1, "local-other", "10:30")]),
      { missing: [], corrections: [{ _id: 1, play: song }] },
    );
  });

  it("stay identified when imported again without the playlists", () => {
    assert.deepEqual(
      matchStoredPlays([unidentified], [stored(1, "local-song", "10:30")]),
      { missing: [], corrections: [] },
    );
  });

  it("stand for one play each, when two end within the same minute", () => {
    assert.deepEqual(
      matchStoredPlays(
        [unidentified, song],
        [stored(1, "local-song", "10:30")],
      ),
      { missing: [unidentified], corrections: [] },
    );
  });

  it("stand for the play that ended within a minute of them", () => {
    const later = play("local-song", "10:30:45");

    assert.deepEqual(
      matchStoredPlays([later], [stored(1, "local-song", "10:30")]),
      { missing: [], corrections: [] },
    );
    assert.deepEqual(
      matchStoredPlays([later], [stored(1, "local-unidentified", "10:30")]),
      { missing: [], corrections: [{ _id: 1, play: later }] },
    );
  });

  it("stand for no play that ended a minute away or more", () => {
    const later = play("local-song", "10:31");

    assert.deepEqual(
      matchStoredPlays([later], [stored(1, "local-song", "10:30")]),
      { missing: [later], corrections: [] },
    );
  });

  it("stay identified when the play of the next minute is imported unidentified", () => {
    assert.deepEqual(
      matchStoredPlays(
        [unidentified, play("local-other", "10:31")],
        [
          stored(1, "local-song", "10:30"),
          stored(2, "local-unidentified", "10:31"),
        ],
      ).corrections.map(({ _id }) => _id),
      [2],
    );
  });

  it("stand for the plays in the order they were played, whatever the order they are given in", () => {
    const first = play("local-song", "10:30:00");
    const second = play("local-other", "10:30:55");

    assert.deepEqual(
      matchStoredPlays(
        [second, first],
        [
          stored(1, "local-unidentified", "10:29:58"),
          stored(2, "local-unidentified", "10:31:50"),
        ],
      ),
      {
        missing: [],
        corrections: [
          { _id: 1, play: first },
          { _id: 2, play: second },
        ],
      },
    );
  });

  it("stand each for the play of their minute, when several end within a minute", () => {
    const first = play("local-song", "10:30:50");
    const second = play("local-other", "10:31:40");

    assert.deepEqual(
      matchStoredPlays(
        [first, second],
        [
          stored(2, "local-unidentified", "10:31"),
          stored(1, "local-unidentified", "10:30"),
        ],
      ),
      {
        missing: [],
        corrections: [
          { _id: 1, play: first },
          { _id: 2, play: second },
        ],
      },
    );
  });
});

describe("the artists a local file counts for", () => {
  const listened = new Map([
    ["Earth, Wind & Fire", "spotify-ewf"],
    ["Daft Punk", "spotify-daft-punk"],
  ]);
  const local = (name) => ({ id: toLocalId("artist", name), name });

  it("are the artist the user listens to under the whole name", () => {
    assert.deepEqual(
      getArtistsOfFile("Earth, Wind & Fire", listened, new Map()),
      [{ id: "spotify-ewf", name: "Earth, Wind & Fire" }],
    );
  });

  it("are each artist the name lists, listened to or local", () => {
    assert.deepEqual(
      getArtistsOfFile("Daft Punk, The Weeknd", listened, new Map()),
      [{ id: "spotify-daft-punk", name: "Daft Punk" }, local("The Weeknd")],
    );
  });

  it("are the Spotify artist a local one is linked to", () => {
    const links = new Map([["The Weeknd", "spotify-the-weeknd"]]);

    assert.deepEqual(
      getArtistsOfFile("Daft Punk, The Weeknd", listened, links),
      [
        { id: "spotify-daft-punk", name: "Daft Punk" },
        { id: "spotify-the-weeknd", name: "The Weeknd" },
      ],
    );
  });

  it("are the linked artist rather than a homonym listened to since", () => {
    const links = new Map([["Earth", "spotify-ewf"]]);
    const homonym = new Map([["Earth", "spotify-earth"]]);

    assert.deepEqual(getArtistsOfFile("Earth", homonym, links), [
      { id: "spotify-ewf", name: "Earth" },
    ]);
  });

  it("are the linked artist once, when two names are linked to it", () => {
    const links = new Map([
      ["Earth", "spotify-ewf"],
      ["Wind & Fire", "spotify-ewf"],
    ]);

    assert.deepEqual(getArtistsOfFile("Earth, Wind & Fire", new Map(), links), [
      { id: "spotify-ewf", name: "Earth" },
    ]);
  });

  it("are the unidentified artist when the file names none", () => {
    assert.deepEqual(getArtistsOfFile("", listened, new Map()), [
      { id: "local-unidentified", name: "" },
    ]);
  });
});
