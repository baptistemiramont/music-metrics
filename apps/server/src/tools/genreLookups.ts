import {
  getArtistIdsToLookUp,
  storeMusicBrainzGenres,
} from "../database/queries/genres";
import { logger } from "./logger";
import { genresOnMusicBrainz, musicBrainz } from "./musicBrainz";
import { wait } from "./retry";

// Half a minute of requests at a time
const BATCH_SIZE = 15;
const IDLE_MS = 10 * 60 * 1000;

// Asks MusicBrainz for the genres of a batch of artists, one after the
// other, and returns how many it asked about. Stops once MusicBrainz cannot
// answer, the artist it was asked about staying to ask.
export async function lookUpGenres(server = musicBrainz, now = new Date()) {
  const ids = await getArtistIdsToLookUp(BATCH_SIZE, now);
  for (const id of ids) {
    const genres = await genresOnMusicBrainz(id, server);
    await storeMusicBrainzGenres(id, genres, now);
  }
  return ids.length;
}

// Runs for good, from the start of the server: what is left to ask is read
// from the database, so a restart continues where the last run stopped.
export async function genreLookupLoop() {
  while (true) {
    try {
      const asked = await lookUpGenres();
      if (asked > 0) {
        logger.info(`[genres] looked up ${asked} artists on MusicBrainz`);
        continue;
      }
    } catch (error) {
      logger.warn(
        `[genres] lookups paused: ${error instanceof Error ? error.message : error}`,
      );
    }
    await wait(IDLE_MS);
  }
}
