import {
  deleteUnusedAwaited,
  getAwaitedVersion,
  getAwaitedVersions,
  getNamesOfAwaited,
  replaceAwaitedAlbum,
  replaceAwaitedArtist,
  stopAwaiting,
  storeDetails,
} from "../database/queries/awaitedDetails";
import {
  createAlbumIfMissing,
  createArtistIfMissing,
} from "../database/queries/localFiles";
import {
  creditEveryListenOf,
  deleteListens,
  getEveryListenOf,
  moveListensTo,
  timeListens,
} from "../database/queries/listens";
import { getAdminUser } from "../database/queries/tools";
import { getStoredVersions } from "../database/queries/track";
import { SpotifyTrack, Track } from "../database/schemas/track";
import {
  completeArtists,
  DUPLICATE_KEY,
  toIncompleteArtist,
} from "../spotify/dbTools";
import { backgroundTurn } from "./apis/backgroundTurn";
import { HeldBackError } from "./apis/heldBack";
import { requestSource } from "./apis/requestSource";
import { SEVERAL_TRACKS_MAX, SpotifyAPI } from "./apis/spotifyApi";
import { isAwaitedId } from "./awaitedDetails";
import { uniqBy } from "./arrays";
import { matchStoredListens } from "./importers/storedPlays";
import { isrcOf } from "./isrc";
import { longWriteDbLock } from "./lock";
import { logger } from "./logger";
import { wait } from "./retry";
import { primaryIdOf } from "./versions";

const ARTISTS_AT_ONCE = 10;
const IDLE_MS = 60 * 1000;
// After a failure, an access Spotify refuses for one
const FAILED_MS = 10 * 60 * 1000;
const RESUME_MARGIN_MS = 5 * 1000;

// The version the song of this ISRC already counts under, if another one.
async function getPrimaryIdOfIsrc(id: string, isrc: string | undefined) {
  if (!isrc) {
    return undefined;
  }
  const stored = await getStoredVersions([], [isrc]);
  const version = stored.find((candidate) => candidate.isrc === isrc);
  if (!version) {
    return undefined;
  }
  const primaryId = primaryIdOf(
    version,
    new Map(stored.map((candidate) => [candidate.id, candidate])),
  );
  return primaryId === id ? undefined : primaryId;
}

// What the export named and Spotify now tells: the same names stand for the
// same album and artist wherever the import wrote them.
async function replaceAwaited(version: Track, details: SpotifyTrack) {
  const [awaitedArtistId = ""] = version.artists;
  const [artist] = details.artists;
  const names = await getNamesOfAwaited(version.album, awaitedArtistId);
  if (artist && isAwaitedId(awaitedArtistId) && names.artist === artist.name) {
    await replaceAwaitedArtist(awaitedArtistId, artist.id);
  }
  if (isAwaitedId(version.album) && names.album === details.album.name) {
    await replaceAwaitedAlbum(version.album, details.album.id);
  }
}

// The two versions are the same song: a play the server recorded under one and
// the import stored under the other is a single listen, the one stored first.
async function mergeListens(versionId: string, primaryId: string) {
  const ofPrimary = await getEveryListenOf(primaryId);
  const byOwner = Map.groupBy(await getEveryListenOf(versionId), ({ owner }) =>
    owner.toString(),
  );
  for (const [owner, listens] of byOwner) {
    const plays = listens.flatMap(({ _id, played_at: playedAt, playedMs }) =>
      playedMs === undefined
        ? []
        : [{ _id, songId: primaryId, playedAt, playedMs }],
    );
    const { matched } = matchStoredListens(
      plays,
      ofPrimary.filter((listen) => listen.owner.toString() === owner),
    );
    if (matched.length > 0) {
      await deleteListens(matched.map(({ play }) => play._id));
      await timeListens(
        matched.map(({ play, listen }) => ({ ...play, _id: listen._id })),
      );
    }
  }
  await moveListensTo(versionId, primaryId);
}

// Its song is known under another version when they share an ISRC.
async function storeVersion(id: string, details: SpotifyTrack) {
  const { external_ids: _externalIds, ...told } = details;
  const track = {
    ...told,
    id,
    album: details.album.id,
    artists: details.artists.map((artist) => artist.id),
  };
  const isrc = isrcOf(details);
  const primaryId = await getPrimaryIdOfIsrc(id, isrc);
  if (primaryId) {
    await mergeListens(id, primaryId);
    await storeDetails(id, { ...track, mergedInto: primaryId });
    return;
  }
  try {
    await storeDetails(id, isrc ? { ...track, isrc } : track);
  } catch (error) {
    if ((error as { code?: number }).code !== DUPLICATE_KEY) {
      throw error;
    }
    // Its song was stored meanwhile: the ISRC lookups find it to merge
    await storeDetails(id, track);
  }
}

// The version is written after its listens: stopped before, its details are
// asked again.
async function storeDetailsOf(version: Track, details: SpotifyTrack) {
  const { album, artists } = details;
  await createAlbumIfMissing({
    ...album,
    artists: album.artists.map((artist) => artist.id),
  });
  for (const artist of artists) {
    await createArtistIfMissing(
      toIncompleteArtist(artist, version.detailsAwaited),
    );
  }
  await replaceAwaited(version, details);
  await creditEveryListenOf(version.id, {
    albumId: album.id,
    artistIds: artists.map((artist) => artist.id),
    durationMs: details.duration_ms,
  });
  await storeVersion(version.id, details);
  await deleteUnusedAwaited(version);
}

// Those of these versions whose details were awaited have them at hand: played
// again, or found by a search.
export async function storeDetailsAtHand(spotifyTracks: SpotifyTrack[]) {
  await longWriteDbLock.lock();
  try {
    for (const details of uniqBy(spotifyTracks, ({ id }) => id)) {
      const version = await getAwaitedVersion(details.id);
      if (version) {
        await storeDetailsOf(version, details);
      }
    }
  } finally {
    longWriteDbLock.unlock();
  }
}

// What completing the details asks of Spotify
export type DetailsClient = Pick<
  SpotifyAPI,
  "getSeveralTracks" | "getArtistIfAny"
>;

// Asks Spotify for the versions the imports stored with what their export
// told, those listened to last first, then for the images of the artists.
// Gives how many it asked for.
export async function completeDetails(client: DetailsClient) {
  const versions = await getAwaitedVersions(SEVERAL_TRACKS_MAX);
  if (versions.length === 0) {
    return completeArtists(client, ARTISTS_AT_ONCE);
  }
  const found = await client.getSeveralTracks(versions.map(({ id }) => id));
  await longWriteDbLock.lock();
  try {
    for (const [index, { id }] of versions.entries()) {
      // Read again: the details of the versions before may have told its
      // album or its artist
      const version = await getAwaitedVersion(id);
      const details = found[index];
      if (version && details) {
        await storeDetailsOf(version, details);
      } else if (version) {
        // Spotify no longer has it: its listens keep the names of the export
        await stopAwaiting(id);
      }
    }
  } finally {
    longWriteDbLock.unlock();
  }
  logger.info(`[details] completed ${versions.length} versions`);
  return versions.length;
}

async function completeDetailsForever() {
  while (true) {
    let waitMs = IDLE_MS;
    try {
      const admin = await getAdminUser();
      const asked = admin
        ? await completeDetails(
            new SpotifyAPI(admin._id.toString(), backgroundTurn),
          )
        : 0;
      waitMs = asked > 0 ? 0 : IDLE_MS;
    } catch (error) {
      logger.warn(
        `[details] paused: ${error instanceof Error ? error.message : error}`,
      );
      waitMs =
        error instanceof HeldBackError
          ? error.retryAt.getTime() - Date.now() + RESUME_MARGIN_MS
          : FAILED_MS;
    }
    await wait(Math.max(waitMs, 0));
  }
}

// Runs for good: what is left to ask is read from the database, so a restart
// continues where the last run stopped. Its requests are those of the imports.
export const detailLookupLoop = () =>
  requestSource.run("imports", completeDetailsForever);
