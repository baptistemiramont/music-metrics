import { awaitSince } from "../../database/queries/awaitedDetails";
import {
  addListens,
  correctListen,
  getListensBetween,
  NewListen,
  removeListens,
  timeListens,
} from "../../database/queries/listens";
import {
  createAlbumIfMissing,
  createArtistIfMissing,
  createTrackIfMissing,
  findAlbumOfArtist,
  findListenedArtistByName,
} from "../../database/queries/localFiles";
import { getPrimaryIds, getTracks } from "../../database/queries/track";
import { isAwaitedId, toAwaitedId } from "../awaitedDetails";
import { logger } from "../logger";
import {
  batchesOf,
  isToTheMinute,
  listedOnce,
  matchStoredListens,
} from "./storedPlays";

// A play of the extended streaming history, of a version Spotify names.
export interface ExtendedPlay {
  versionId: string;
  title: string;
  artist: string;
  album: string;
  playedAt: Date;
  playedMs: number;
}

const AROUND_MS = 15 * 60 * 1000;

// Kept from one file to the next: the artists by their names, which most of
// the files share.
export type ArtistIds = Map<string, string>;

async function getArtistId(userId: string, name: string, known: ArtistIds) {
  const kept = known.get(name);
  if (kept) {
    return kept;
  }
  const listened = await findListenedArtistByName(userId, name);
  const id = listened?.id ?? toAwaitedId("artist", name);
  if (!listened) {
    await createArtistIfMissing({
      id,
      name,
      type: "artist",
      uri: "",
      href: "",
      external_urls: {},
      genres: [],
      images: [],
    });
  }
  known.set(name, id);
  return id;
}

async function getAlbumId(name: string, artistId: string) {
  const found = isAwaitedId(artistId)
    ? undefined
    : await findAlbumOfArtist(name, artistId);
  if (found) {
    return found.id;
  }
  const id = toAwaitedId("album", artistId, name);
  await createAlbumIfMissing({
    id,
    name,
    album_type: "album",
    type: "album",
    artists: [artistId],
    images: [],
  });
  return id;
}

// Stores the versions never met with what the export tells, for Spotify to be
// asked for the rest later. Its longest play stands for its duration.
async function storeUnknownVersions(
  userId: string,
  plays: ExtendedPlay[],
  known: ArtistIds,
) {
  const versions = new Map<string, ExtendedPlay>();
  for (const play of plays) {
    const { playedAt, playedMs } = versions.get(play.versionId) ?? play;
    versions.set(play.versionId, {
      ...play,
      playedAt: playedAt > play.playedAt ? playedAt : play.playedAt,
      playedMs: Math.max(playedMs, play.playedMs),
    });
  }
  const stored = new Set(
    (await getTracks([...versions.keys()])).map(({ id }) => id),
  );
  for (const [id, version] of versions) {
    if (stored.has(id)) {
      await awaitSince(id, version.playedAt);
      continue;
    }
    const artistId = await getArtistId(userId, version.artist, known);
    await createTrackIfMissing({
      id,
      name: version.title,
      type: "track",
      uri: `spotify:track:${id}`,
      is_local: false,
      duration_ms: version.playedMs,
      artists: [artistId],
      album: await getAlbumId(version.album, artistId),
      detailsAwaited: version.playedAt,
    });
  }
}

// Stores the listens of these plays without a request to Spotify. Those
// stored before take the time of their play, and the listens of the account
// data its version too.
export async function storeExtendedPlays(
  userId: string,
  plays: ExtendedPlay[],
  known: ArtistIds,
) {
  if (plays.length === 0) {
    return;
  }
  await storeUnknownVersions(userId, plays, known);
  const versionIds = [...new Set(plays.map(({ versionId }) => versionId))];
  const primaryIds = await getPrimaryIds(versionIds);
  const tracks = new Map(
    (await getTracks(versionIds)).map((track) => [track.id, track]),
  );
  const listed = plays.map((play) => ({
    ...play,
    songId: primaryIds.get(play.versionId) ?? play.versionId,
  }));
  const once = listedOnce(listed);
  const stored = await getListensBetween(
    userId,
    new Date(once[0]!.playedAt.getTime() - AROUND_MS),
    new Date(once.at(-1)!.playedAt.getTime() + AROUND_MS),
  );
  const { missing, matched, storedTwice } = matchStoredListens(
    once,
    stored,
    listed,
  );

  const toListen = (play: (typeof once)[number]): NewListen => {
    const track = tracks.get(play.versionId)!;
    return {
      id: play.songId,
      albumId: track.album,
      artistIds: [...track.artists],
      durationMs: track.duration_ms,
      played_at: play.playedAt,
      playedMs: play.playedMs,
    };
  };
  const toTime = [];
  for (const { play, listen } of matched) {
    if (isToTheMinute(listen)) {
      await correctListen(userId, listen._id, toListen(play));
    } else if (listen.playedMs === undefined) {
      const { playedAt, playedMs } = play;
      toTime.push({ _id: listen._id, playedAt, playedMs });
    }
  }
  if (toTime.length > 0) {
    await timeListens(toTime);
  }
  if (storedTwice.length > 0) {
    // Removed rather than deleted, for the account to restore them
    await removeListens(
      userId,
      storedTwice.map(({ _id }) => _id.toString()),
    );
  }
  for (const batch of batchesOf(missing)) {
    await addListens(userId, batch.map(toListen));
  }
  logger.info(
    `${plays.length} plays read: ${missing.length} added, ${matched.length} already stored, ${storedTwice.length} stored twice removed`,
  );
}
