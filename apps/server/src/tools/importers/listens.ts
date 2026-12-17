import {
  addTrackIdsToUser,
  getCloseTrackId,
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
// play less than this apart from another of the same song is the same.
const SAME_PLAY_SECONDS = 60;

export const fromSpotify = (track: SpotifyTrack): ListenedVersion => ({
  id: track.id,
  name: track.name,
  albumId: track.album.id,
  artistIds: track.artists.map((artist) => artist.id),
  durationMs: track.duration_ms,
});

// The tracks are stored by now: a version merged into another song counts
// under its primary version.
export const storeListens = async (userId: string, listens: Listen[]) => {
  const primaryIds = await getPrimaryIds([
    ...new Set(listens.map((listen) => listen.track.id)),
  ]);
  const toStore: Omit<Infos, "owner">[] = [];
  for (const { track, playedAt } of listens) {
    const id = primaryIds.get(track.id) ?? track.id;
    const storedClose = await getCloseTrackId(
      userId,
      id,
      playedAt,
      SAME_PLAY_SECONDS,
    );
    const closeInBatch = toStore.some(
      (listen) =>
        listen.id === id &&
        Math.abs(listen.played_at.getTime() - playedAt.getTime()) <
          SAME_PLAY_SECONDS * 1000,
    );
    if (storedClose.length > 0 || closeInBatch) {
      logger.info(`${track.name} was duplicate`);
      continue;
    }
    const [primaryArtistId] = track.artistIds;
    if (!primaryArtistId) {
      continue;
    }
    toStore.push({
      played_at: playedAt,
      id,
      primaryArtistId,
      albumId: track.albumId,
      artistIds: track.artistIds,
      durationMs: track.durationMs,
    });
  }
  await addTrackIdsToUser(userId, toStore);
  const first = minOfArray(toStore, (listen) => listen.played_at.getTime());
  if (first) {
    await storeFirstListenedAtIfLess(userId, new Date(first.min));
  }
};
