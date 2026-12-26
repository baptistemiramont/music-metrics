import { hasTracklist, storeTracklist } from "../database/queries/album";
import { TracklistVersion } from "../database/schemas/album";
import { SpotifyTrack } from "../database/schemas/track";
import { requestSource } from "./apis/requestSource";
import { isrcOf } from "./isrc";
import { NOT_ON_SPOTIFY } from "./awaitedDetails";
import { logger } from "./logger";

// What listing the tracklist of an album asks of Spotify
export interface TracklistSource {
  getAlbumVersionIds(albumId: string): Promise<string[]>;
  getSeveralTracks(ids: string[]): Promise<(SpotifyTrack | undefined)[]>;
}

// Asks Spotify once for the tracklist of an album, each version with the ISRC
// that names its song, and keeps it on the album. A failure keeps nothing, for
// the next view of the album to ask again, and is not thrown: the album shows
// the songs played from it meanwhile. An album of local files is not on
// Spotify, nor is one Spotify is still to tell: they show the songs played
// from them.
export const keepTracklist = (spotify: TracklistSource, albumId: string) =>
  requestSource.run("tracklists", () =>
    fetchAndStoreTracklist(spotify, albumId),
  );

async function fetchAndStoreTracklist(
  spotify: TracklistSource,
  albumId: string,
) {
  if (NOT_ON_SPOTIFY.test(albumId)) {
    return;
  }
  try {
    if (await hasTracklist(albumId)) {
      return;
    }
    const ids = await spotify.getAlbumVersionIds(albumId);
    const tracks = await spotify.getSeveralTracks(ids);
    const tracklist: TracklistVersion[] = ids.map((id, index) => {
      const isrc = isrcOf(tracks[index]);
      return isrc ? { id, isrc } : { id };
    });
    await storeTracklist(albumId, tracklist);
  } catch (error) {
    logger.warn(
      `Spotify did not list the tracklist of the album ${albumId}: ${error instanceof Error ? error.message : error}`,
    );
  }
}
