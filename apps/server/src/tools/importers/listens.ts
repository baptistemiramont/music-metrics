import {
  addTrackIdsToUser,
  getListensOfSongsBetween,
  getPrimaryIds,
  storeFirstListenedAtIfLess,
} from "../../database";
import { Infos } from "../../database/schemas/info";
import { SpotifyTrack } from "../../database/schemas/track";
import { minOfArray } from "../arrays";
import { logger } from "../logger";

// What a listen takes of the version played, returned by Spotify or already
// stored.
export type ListenedVersion = Pick<
  Infos,
  "id" | "albumId" | "artistIds" | "durationMs"
> & { name: string };

export interface Listen {
  track: ListenedVersion;
  playedAt: Date;
}

// The two exports write the end of a play to the minute or to the second: a
// play less than a minute apart from another of the same song is the same.
const SAME_PLAY_MS = 60 * 1000;
// How much later than a play of an export a stored listen of its song is when
// it is the same play, bounds left out. The server records a play a few
// seconds after the end the export gives it, some up to 15 minutes after, as
// the fork measured on a year of listens (TheTastyHanuta/your_spotify,
// matching.ts).
const SAME_PLAY_LATE_BY = { min: -SAME_PLAY_MS, max: 15 * 60 * 1000 };

export const fromSpotify = (track: SpotifyTrack): ListenedVersion => ({
  id: track.id,
  name: track.name,
  albumId: track.album.id,
  artistIds: track.artists.map((artist) => artist.id),
  durationMs: track.duration_ms,
});

export interface Play {
  // The primary version played
  songId: string;
  playedAt: Date;
}

// What an import keeps from one batch of listens to the next: its batches do
// not follow the order of play, and a play it lists twice can straddle 2 of
// them.
export interface ImportMemory {
  // The stored listens that count a play of the export already, those it
  // stored included.
  countedListens: Set<string>;
  // The plays of the previous batch, without those it lists twice.
  lastPlays: Play[];
}

export const newImportMemory = (): ImportMemory => ({
  countedListens: new Set(),
  lastPlays: [],
});

// The plays the export lists once: one less than SAME_PLAY_MS after an earlier
// one of the same song, in the batch or the one before, is listed twice.
const listedOnce = <P extends Play>(plays: P[], before: Play[]) => {
  const once: P[] = [];
  for (const play of plays) {
    const twice = [...before, ...once].some(
      (earlier) =>
        earlier.songId === play.songId &&
        Math.abs(earlier.playedAt.getTime() - play.playedAt.getTime()) <
          SAME_PLAY_MS,
    );
    if (!twice) {
      once.push(play);
    }
  }
  return once;
};

// The plays a stored listen of their song counts already, the closest pairs
// first. A stored listen counts one play at most, so a song played on repeat
// keeps the plays the server missed. The listens they pair with join the
// counted ones.
const countedByStoredListens = async (
  userId: string,
  plays: Play[],
  countedListens: Set<string>,
) => {
  const counted = new Set<Play>();
  if (plays.length === 0) {
    return counted;
  }
  const times = plays.map((play) => play.playedAt.getTime());
  const listens = await getListensOfSongsBetween(
    userId,
    [...new Set(plays.map((play) => play.songId))],
    new Date(Math.min(...times) + SAME_PLAY_LATE_BY.min),
    new Date(Math.max(...times) + SAME_PLAY_LATE_BY.max),
  );
  const pairs = plays.flatMap((play) =>
    listens.flatMap((listen) => {
      const lateBy = listen.played_at.getTime() - play.playedAt.getTime();
      return listen.id === play.songId &&
        lateBy > SAME_PLAY_LATE_BY.min &&
        lateBy < SAME_PLAY_LATE_BY.max
        ? [
            {
              play,
              listenId: listen._id.toString(),
              distance: Math.abs(lateBy),
            },
          ]
        : [];
    }),
  );
  // A stable sort: at the same distance, the earlier play of the batch goes
  // first, then the earlier listen.
  pairs.sort((a, b) => a.distance - b.distance);
  for (const { play, listenId } of pairs) {
    if (!counted.has(play) && !countedListens.has(listenId)) {
      counted.add(play);
      countedListens.add(listenId);
    }
  }
  return counted;
};

// The tracks are stored by now: a version merged into another song counts
// under its primary version. An import passes the same memory to each of its
// batches.
export const storeListens = async (
  userId: string,
  listens: Listen[],
  memory = newImportMemory(),
) => {
  const primaryIds = await getPrimaryIds([
    ...new Set(listens.map((listen) => listen.track.id)),
  ]);
  const plays = listens.map((listen) => ({
    listen,
    songId: primaryIds.get(listen.track.id) ?? listen.track.id,
    playedAt: listen.playedAt,
  }));
  const once = listedOnce(plays, memory.lastPlays);
  memory.lastPlays = once;
  const counted = await countedByStoredListens(
    userId,
    once,
    memory.countedListens,
  );
  const toStore: Omit<Infos, "owner">[] = [];
  for (const play of plays) {
    const { track, playedAt } = play.listen;
    if (!once.includes(play) || counted.has(play)) {
      logger.info(`${track.name} was duplicate`);
      continue;
    }
    const [primaryArtistId] = track.artistIds;
    if (!primaryArtistId) {
      continue;
    }
    toStore.push({
      played_at: playedAt,
      id: play.songId,
      primaryArtistId,
      albumId: track.albumId,
      artistIds: track.artistIds,
      durationMs: track.durationMs,
    });
  }
  const stored = await addTrackIdsToUser(userId, toStore);
  for (const listen of stored) {
    memory.countedListens.add(listen._id.toString());
  }
  const first = minOfArray(toStore, (listen) => listen.played_at.getTime());
  if (first) {
    await storeFirstListenedAtIfLess(userId, new Date(first.min));
  }
};
