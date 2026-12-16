import { createHash } from "crypto";

import { z } from "zod";

const LOCAL_ID_PREFIX = "local-";

// The ids of the tracks, albums and artists that Spotify does not know.
export const LOCAL_ID = new RegExp(`^${LOCAL_ID_PREFIX}`);

// The track, the album and the artist of the plays that could not be
// recognized, and the album and the artist of the files that do not tell
// theirs: several of them under a single id, which no ranking can hold.
export const UNIDENTIFIED_LOCAL_ID = `${LOCAL_ID_PREFIX}unidentified`;

export const isLocalId = (id: string) => LOCAL_ID.test(id);

type LocalKind = "track" | "album" | "artist";

// Stands for the Spotify id of what Spotify does not know: the same file gets
// the same id at each import.
export const toLocalId = (kind: LocalKind, ...parts: string[]) =>
  LOCAL_ID_PREFIX +
  createHash("sha256")
    .update(JSON.stringify([kind, ...parts]))
    .digest("hex")
    .slice(0, 22);

// A file the user added to Spotify, which Spotify does not know: it has no id,
// only the URI written in the playlists that hold it.
export interface LocalFile {
  uri: string;
  artist: string;
  album: string;
  title: string;
  seconds: number;
}

export const playlistFileSchema = z.object({
  playlists: z.array(
    z.object({
      items: z.array(
        z.object({ localTrack: z.object({ uri: z.string() }).nullish() }),
      ),
    }),
  ),
});

export type PlaylistFile = z.infer<typeof playlistFileSchema>;

// The files write their accents as they like, Spotify in a single character.
const decode = (part: string) =>
  decodeURIComponent(part.replaceAll("+", " ")).normalize("NFC");

// spotify:local:artist:album:title:seconds, where only the title and the
// seconds are always there.
export function readUri(uri: string): LocalFile | undefined {
  const match = /^spotify:local:([^:]*):([^:]*):([^:]+):(\d+)$/.exec(uri);
  if (!match) {
    return undefined;
  }
  const [, artist = "", album = "", title = "", seconds] = match;
  try {
    return {
      uri,
      artist: decode(artist),
      album: decode(album),
      title: decode(title),
      seconds: Number(seconds),
    };
  } catch {
    return undefined;
  }
}

// The artist tag of a file lists its artists separated by commas.
export const artistNamesOf = (tag: string) => tag.split(", ");

// An artist a local file counts for: its name only matters to a local one.
export interface ArtistOfFile {
  id: string;
  name: string;
}

// The artist tag of a file names an artist the user listens to on Spotify, or
// lists several separated by commas. What a name stands for is the id of the
// Spotify artist the user listens to under it, given in `listened`, or the one
// a user linked its local artist to, given in `links`.
export function getArtistsOfFile(
  tag: string,
  listened: Map<string, string>,
  links: Map<string, string>,
): ArtistOfFile[] {
  if (!tag) {
    return [{ id: UNIDENTIFIED_LOCAL_ID, name: "" }];
  }
  // The link a user chose outweighs a homonym they listened to since.
  const standsFor = (name: string) => links.get(name) ?? listened.get(name);
  const whole = standsFor(tag);
  if (whole) {
    return [{ id: whole, name: tag }];
  }
  const artists = new Map<string, ArtistOfFile>();
  for (const name of artistNamesOf(tag)) {
    const id = standsFor(name) ?? toLocalId("artist", name);
    if (!artists.has(id)) {
      artists.set(id, { id, name });
    }
  }
  return [...artists.values()];
}

export function readLocalFiles(playlistFiles: PlaylistFile[]): LocalFile[] {
  const files = new Map<string, LocalFile>();
  for (const { playlists } of playlistFiles) {
    for (const { localTrack } of playlists.flatMap(({ items }) => items)) {
      const file = localTrack && readUri(localTrack.uri);
      if (file) {
        const { artist, album, title, seconds } = file;
        files.set(JSON.stringify([artist, album, title, seconds]), file);
      }
    }
  }
  return [...files.values()];
}

export interface HistoryLine {
  endTime: string;
  artistName: string;
  trackName: string;
  msPlayed: number;
}

export interface LocalPlay {
  playedAt: Date;
  msPlayed: number;
  // Missing when the play could not be recognized.
  file: LocalFile | undefined;
}

// A song skipped before was not listened to.
export const MIN_PLAYED_MS = 30 * 1000;

// What the account data writes for the local files, whose title it leaves out.
export const UNTITLED = {
  trackName: "Unknown Track",
  artistName: "Unknown Artist",
};

export const isUntitled = ({ trackName, artistName }: HistoryLine) =>
  trackName === UNTITLED.trackName && artistName === UNTITLED.artistName;

// How long it was played is all that is left of an untitled play: played to its
// end, a local file is recognized by its duration. A play cut short may last as
// long as another file, and be taken for it.
export function getLocalPlays(
  history: HistoryLine[],
  files: LocalFile[],
): LocalPlay[] {
  const plays = new Map<string, LocalPlay>();
  for (const line of history) {
    if (!isUntitled(line) || line.msPlayed < MIN_PLAYED_MS) {
      continue;
    }
    const seconds = Math.floor(line.msPlayed / 1000);
    const [file, ...others] = files.filter((f) => f.seconds === seconds);
    plays.set(`${line.endTime} ${line.msPlayed}`, {
      playedAt: new Date(`${line.endTime}Z`),
      msPlayed: line.msPlayed,
      file: others.length === 0 ? file : undefined,
    });
  }
  return [...plays.values()];
}

export const isLocalUri = (uri: string | null) =>
  uri?.startsWith("spotify:local:") ?? false;

// A line of the extended streaming history, where a local file would keep the
// URI the playlists give it: no export has shown it yet.
export interface ExtendedHistoryLine {
  ts: string;
  ms_played: number;
  spotify_track_uri: string | null;
}

// The plays of local files the extended streaming history names by their URI.
// One whose URI cannot be read stays unidentified.
export function getLocalPlaysOfExtendedHistory(
  history: ExtendedHistoryLine[],
): LocalPlay[] {
  const plays = new Map<string, LocalPlay>();
  for (const { ts, ms_played, spotify_track_uri: uri } of history) {
    if (!uri || !isLocalUri(uri) || ms_played < MIN_PLAYED_MS) {
      continue;
    }
    plays.set(`${ts} ${ms_played}`, {
      playedAt: new Date(ts),
      msPlayed: ms_played,
      file: readUri(uri),
    });
  }
  return [...plays.values()];
}

interface IdentifiedPlay {
  id: string;
  playedAt: Date;
}

interface StoredPlay {
  _id: unknown;
  id: string;
  played_at: Date;
}

// The account data writes the minute a play ended at, the extended streaming
// history its second: the same play ends less than a minute apart in both.
const SAME_PLAY_MS = 60 * 1000;

// The stored plays go in slots as long as that: a play is the same as one of
// its slot or of the slots on either side.
const slotOf = (date: Date) => Math.floor(date.getTime() / SAME_PLAY_MS);

// Compares the plays of local files to the ones of an earlier import: stored
// under their track, under another file or no title, or under the homonym the
// search of Spotify used to find. Each stored play stands for one play at most:
// in the order they were played, each play takes the earliest stored one that
// ended less than a minute apart.
export function matchStoredPlays<
  Play extends IdentifiedPlay,
  Stored extends StoredPlay,
>(plays: Play[], stored: Stored[]) {
  // The stored plays that stand for none yet, by the slot they were played at,
  // the earliest first.
  const unmatchedStored = new Map<number, Stored[]>();
  const byTime = [...stored].sort(
    (a, b) => a.played_at.getTime() - b.played_at.getTime(),
  );
  for (const candidate of byTime) {
    const slot = slotOf(candidate.played_at);
    unmatchedStored.set(slot, [
      ...(unmatchedStored.get(slot) ?? []),
      candidate,
    ]);
  }
  const corrections: { _id: Stored["_id"]; play: Play }[] = [];

  // Gives back the plays that no stored one stands for.
  const withoutStored = (
    candidates: Play[],
    standsFor: (candidate: Stored, play: Play) => boolean,
    onMatch?: (candidate: Stored, play: Play) => void,
  ) =>
    candidates.filter((play) => {
      const time = play.playedAt.getTime();
      const slot = slotOf(play.playedAt);
      const found = [slot - 1, slot, slot + 1]
        .flatMap((around) => unmatchedStored.get(around) ?? [])
        .find(
          (candidate) =>
            Math.abs(candidate.played_at.getTime() - time) < SAME_PLAY_MS &&
            standsFor(candidate, play),
        );
      if (!found) {
        return true;
      }
      const foundSlot = slotOf(found.played_at);
      unmatchedStored.set(
        foundSlot,
        (unmatchedStored.get(foundSlot) ?? []).filter(
          (candidate) => candidate !== found,
        ),
      );
      onMatch?.(found, play);
      return false;
    });

  const notUnderTheirTrack = withoutStored(
    [...plays].sort((a, b) => a.playedAt.getTime() - b.playedAt.getTime()),
    (candidate, play) => candidate.id === play.id,
  );
  // An unidentified play does not replace a file identified before.
  const notCorrected = withoutStored(
    notUnderTheirTrack,
    ({ id }, play) => play.id !== UNIDENTIFIED_LOCAL_ID || !isLocalId(id),
    ({ _id }, play) => corrections.push({ _id, play }),
  );
  // Imported with the playlists before, and without them now.
  const missing = withoutStored(
    notCorrected,
    (_candidate, play) => play.id === UNIDENTIFIED_LOCAL_ID,
  );
  return { missing, corrections };
}
