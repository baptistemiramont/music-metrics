import { SPOKEN_KINDS, SpokenKind, WaitReason } from "@music-metrics/contract";

import {
  deleteUnusedAwaited,
  getAwaitedVersion,
  getAwaitedVersions,
  getNamesOfAwaited,
  getVersionToSearch,
  markSearched,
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
import {
  getTitleAwaitingCover,
  postponeCover,
  storeCover,
} from "../database/queries/spoken";
import { getAdminUser } from "../database/queries/tools";
import { getStoredVersions } from "../database/queries/track";
import { SpotifyTrack, Track } from "../database/schemas/track";
import {
  completeArtist,
  DUPLICATE_KEY,
  toIncompleteArtist,
} from "../spotify/dbTools";
import { backgroundTurn } from "./apis/backgroundTurn";
import { HeldBackError } from "./apis/heldBack";
import { HttpError } from "./apis/queueHttpClient";
import { requestSource } from "./apis/requestSource";
import { SEVERAL_TRACKS_MAX, SpotifyAPI } from "./apis/spotifyApi";
import { isAwaitedId } from "./awaitedDetails";
import { uniqBy } from "./arrays";
import { removeDiacritics } from "./importers/searchTerms";
import { matchStoredListens } from "./importers/storedPlays";
import { isrcOf } from "./isrc";
import { longWriteDbLock } from "./lock";
import { logger } from "./logger";
import { wait } from "./retry";
import { primaryIdOf } from "./versions";

const IDLE_MS = 60 * 1000;
// After a failure, an access Spotify refuses for one
const FAILED_MS = 10 * 60 * 1000;
// A cover Spotify refuses may be refused for good
const COVER_FAILED_MS = 24 * 60 * 60 * 1000;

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
  | "getSeveralTracks"
  | "searchTracks"
  | "getArtistIfAny"
  | "getEpisodeCovers"
  | "getAudiobookCovers"
>;

async function askSeveralVersions(client: DetailsClient) {
  const versions = await getAwaitedVersions(SEVERAL_TRACKS_MAX);
  if (versions.length === 0) {
    return 0;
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

// A name Spotify cannot read would be refused each time: it is not found.
async function searchTracksOf(
  client: DetailsClient,
  ...names: [string, string]
) {
  try {
    return await client.searchTracks(...names);
  } catch (error) {
    if (error instanceof HttpError && error.status === 400) {
      return [];
    }
    throw error;
  }
}

// Only the version itself is completed, never another one of the same title:
// one the search does not give waits for its id to be asked.
async function searchVersion(client: DetailsClient) {
  const version = await getVersionToSearch();
  if (!version) {
    return 0;
  }
  const { artist } = await getNamesOfAwaited(
    version.album,
    version.artists[0] ?? "",
  );
  if (artist) {
    await storeDetailsAtHand(
      await searchTracksOf(
        client,
        removeDiacritics(version.name),
        removeDiacritics(artist),
      ),
    );
  }
  await markSearched(version.id);
  return 1;
}

// The cover of a podcast or of an audiobook. One Spotify does not have keeps
// none, and one it fails to give leaves the next ones their turn.
async function askCover(client: DetailsClient, kind: SpokenKind, now: Date) {
  const title = await getTitleAwaitingCover(kind, now);
  if (!title) {
    return 0;
  }
  const { _id, spotifyId } = title;
  try {
    const covers =
      kind === "podcast"
        ? await client.getEpisodeCovers(spotifyId)
        : await client.getAudiobookCovers(spotifyId);
    await storeCover(_id, covers ?? []);
  } catch (error) {
    if (!(error instanceof HeldBackError)) {
      await postponeCover(_id, new Date(now.getTime() + COVER_FAILED_MS));
    }
    throw error;
  }
  return 1;
}

// Gives how many versions, artists or covers it asked for.
type Lookup = (client: DetailsClient) => Promise<number>;

interface Hold {
  until: Date;
  // None after a failure, which is asked again soon
  reason?: WaitReason;
}

// Asks Spotify for what the imports stored with the names of their export,
// the latest listens first. Spotify gives each endpoint a quota of its own,
// that of the tracks asked by id running out after a few hundred of them: the
// versions are searched by name too, and once an endpoint is held back the
// others go on.
export function createDetailLookups(now: () => number = Date.now) {
  const lookups = {
    versions: [askSeveralVersions, searchVersion],
    artists: [completeArtist],
    // Apart, as each kind has its own endpoint
    covers: SPOKEN_KINDS.map(
      (kind) => (client: DetailsClient) =>
        askCover(client, kind, new Date(now())),
    ),
  } satisfies Record<string, Lookup[]>;
  const holds = new Map<Lookup, Hold>();
  // How many each one asked for the last time
  const lastAsked = new Map<Lookup, number>();

  // Whatever the failure, the other lookups go on.
  const hold = (lookup: Lookup, error: unknown) => {
    logger.warn(
      `[details] one kind of request waits: ${error instanceof Error ? error.message : error}`,
    );
    holds.set(
      lookup,
      error instanceof HeldBackError
        ? { until: error.retryAt, reason: error.reason }
        : { until: new Date(now() + FAILED_MS) },
    );
  };

  return {
    // One request of each kind that is not held back. Gives how many versions,
    // artists and covers it asked for. The searches of a running import come first:
    // they share a quota.
    async complete(client: DetailsClient, isImporting = false) {
      let total = 0;
      for (const lookup of Object.values(lookups).flat()) {
        const held = holds.get(lookup);
        if (held && now() < held.until.getTime()) {
          continue;
        }
        holds.delete(lookup);
        lastAsked.delete(lookup);
        if (isImporting && lookup === searchVersion) {
          continue;
        }
        try {
          const asked = await lookup(client);
          lastAsked.set(lookup, asked);
          total += asked;
        } catch (error) {
          hold(lookup, error);
        }
      }
      return total;
    },
    // Until when Spotify can be asked for none of these, if so. A failure is
    // asked again too soon to tell.
    getWait(left: keyof typeof lookups) {
      const ways: Lookup[] = lookups[left];
      if (ways.some((lookup) => (lastAsked.get(lookup) ?? 0) > 0)) {
        return undefined;
      }
      const [first] = ways
        .flatMap((lookup) => holds.get(lookup) ?? [])
        .sort((a, b) => a.until.getTime() - b.until.getTime());
      return first?.reason && { until: first.until, reason: first.reason };
    },
  };
}

const detailLookups = createDetailLookups();
export const getDetailsWait = detailLookups.getWait;

async function completeDetailsForever(isImporting: () => boolean) {
  while (true) {
    let asked = 0;
    try {
      const admin = await getAdminUser();
      if (admin) {
        asked = await detailLookups.complete(
          new SpotifyAPI(admin._id.toString(), backgroundTurn),
          isImporting(),
        );
      }
    } catch (error) {
      logger.error("[details] could not be completed", error);
    }
    // What is held back is asked again within a minute of the end of its wait
    if (asked === 0) {
      await wait(IDLE_MS);
    }
  }
}

// Runs for good: what is left to ask is read from the database, so a restart
// continues where the last run stopped. Its requests are those of the imports.
export const detailLookupLoop = (isImporting: () => boolean) =>
  requestSource.run("imports", () => completeDetailsForever(isImporting));
