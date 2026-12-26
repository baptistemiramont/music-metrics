import mongoose from "mongoose";

import { storeInUser } from "../database";
import { TrackModel, AlbumModel, ArtistModel } from "../database/Models";
import { shownGenres } from "../database/queries/genres";
import { addListens, NewListen } from "../database/queries/listens";
import {
  createAlbumIfMissing,
  createArtistIfMissing,
} from "../database/queries/localFiles";
import { getStoredVersions } from "../database/queries/track";
import { Album, SpotifyAlbum } from "../database/schemas/album";
import { Artist, SpotifyArtist } from "../database/schemas/artist";
import { SpotifyTrack, Track } from "../database/schemas/track";
import { QuotaExceededError } from "../tools/apis/queueHttpClient";
import { SpotifyAPI } from "../tools/apis/spotifyApi";
import { isrcOf } from "../tools/isrc";
import { longWriteDbLock } from "../tools/lock";
import { logger } from "../tools/logger";
import { Metrics } from "../tools/metrics";
import { compact, uniqBy } from "../tools/arrays";
import { resolveVersions, StoredVersion } from "../tools/versions";

const toTracks = (userId: string, spotifyTracks: SpotifyTrack[]) => {
  const tracks = spotifyTracks.map<Track>((track) => {
    logger.info(
      `Storing non existing track ${track.name} by ${track.artists[0]?.name}`,
    );
    return {
      ...track,
      album: track.album.id,
      artists: track.artists.map((e) => e.id),
    };
  });
  Metrics.ingestedTracksTotal.inc({ user: userId }, tracks.length);

  return tracks;
};

const toAlbums = (userId: string, spotifyAlbums: SpotifyAlbum[]) => {
  const albums: Album[] = spotifyAlbums.map((alb) => {
    logger.info(
      `Storing non existing album ${alb.name} by ${alb.artists[0]?.name}`,
    );

    return { ...alb, artists: alb.artists.map((art) => art.id) };
  });
  Metrics.ingestedAlbumsTotal.inc({ user: userId }, albums.length);

  return albums;
};

export const getTracks = async (userId: string, ids: string[]) => {
  const client = new SpotifyAPI(userId);
  return toTracks(userId, compact(await client.getTracks(ids)));
};

export const getAlbums = async (userId: string, ids: string[]) => {
  const client = new SpotifyAPI(userId);
  return toAlbums(userId, compact(await client.getAlbums(ids)));
};

export const getArtists = async (userId: string, ids: string[]) => {
  const client = new SpotifyAPI(userId);
  const spotifyArtists = compact(await client.getArtists(ids));

  for (const spotifyArtist of spotifyArtists) {
    logger.info(`Storing non existing artist ${spotifyArtist.name}`);
  }

  Metrics.ingestedArtistsTotal.inc({ user: userId }, spotifyArtists.length);

  return spotifyArtists;
};

export const toIncompleteArtist = (
  artist: SpotifyArtist,
  detailsAwaited = new Date(),
): Artist => ({
  external_urls: artist.external_urls,
  genres: [],
  href: artist.href,
  id: artist.id,
  images: [],
  name: artist.name,
  type: artist.type,
  uri: artist.uri,
  incomplete: true,
  detailsAwaited,
});

// Whoever asks Spotify for the artists, the polling or an import.
type ArtistsClient = Pick<SpotifyAPI, "getArtist">;

// Artist images and genres take one request per artist. Past the Spotify
// quota, artists are stored with what their tracks tell about them, and
// completeArtists fills them in later: nothing waits for the quota to reset.
// A used-up request budget is thrown instead, for the import to wait for it:
// the recording of the listens would complete them outside the budget.
const getArtistsOrIncomplete = async (
  userId: string,
  ids: string[],
  spotifyTracks: SpotifyTrack[],
  client: ArtistsClient,
) => {
  const artists: Artist[] = [];
  const incompleteArtists: Artist[] = [];
  let quotaExceeded = false;

  for (const id of ids) {
    if (!quotaExceeded) {
      try {
        const artist = await client.getArtist(id);
        if (artist) {
          logger.info(`Storing non existing artist ${artist.name}`);
          artists.push(artist);
        }
        continue;
      } catch (error) {
        if (!(error instanceof QuotaExceededError)) {
          throw error;
        }
        quotaExceeded = true;
      }
    }
    const fromTrack = spotifyTracks
      .flatMap((track) => track.artists)
      .find((artist) => artist.id === id);
    if (fromTrack) {
      incompleteArtists.push(toIncompleteArtist(fromTrack));
    }
  }

  if (incompleteArtists.length > 0) {
    logger.info(
      `Storing ${incompleteArtists.length} artists without images until the Spotify quota resets`,
    );
  }
  Metrics.ingestedArtistsTotal.inc(
    { user: userId },
    artists.length + incompleteArtists.length,
  );

  return [...artists, ...incompleteArtists];
};

// Fills in a few incomplete artists, those listened to last first, and gives
// how many it asked Spotify for.
export const completeArtists = async (
  client: Pick<SpotifyAPI, "getArtistIfAny">,
  max: number,
) => {
  const incompleteArtists: Artist[] = await ArtistModel.find({
    incomplete: true,
  })
    .sort({ detailsAwaited: -1 })
    .limit(max);
  let completed = 0;
  for (const { id } of incompleteArtists) {
    const artist = await client.getArtistIfAny(id);
    if (!artist) {
      // Spotify no longer returns it: it keeps what its tracks told about it.
      await ArtistModel.updateOne(
        { id },
        { $unset: { incomplete: 1, detailsAwaited: 1 } },
      );
      continue;
    }
    await ArtistModel.updateOne(
      { id },
      [
        {
          $set: {
            external_urls: { $literal: artist.external_urls },
            spotifyGenres: { $literal: artist.genres ?? [] },
            href: { $literal: artist.href },
            images: { $literal: artist.images ?? [] },
            name: { $literal: artist.name },
            type: { $literal: artist.type },
            uri: { $literal: artist.uri },
          },
        },
        // MusicBrainz may have been asked while it was incomplete
        { $set: { genres: shownGenres } },
        { $unset: ["incomplete", "detailsAwaited"] },
      ],
      { updatePipeline: true },
    );
    completed += 1;
  }
  if (completed > 0) {
    logger.info(`Completed ${completed} artists stored without images`);
  }
  return incompleteArtists.length;
};

// A stored version played again tells its ISRC, which spares looking it up.
// Only a version counted under itself takes it: one counted under another
// song shares that song's ISRC, which only the merge moves.
const storeIsrcsOfStoredVersions = async (
  spotifyTracks: SpotifyTrack[],
  stored: StoredVersion[],
  primaryIdById: Map<string, string>,
) => {
  const storedById = new Map(stored.map((version) => [version.id, version]));
  const updates = uniqBy(spotifyTracks, (track) => track.id).flatMap(
    (track) => {
      const isrc = isrcOf(track);
      const version = storedById.get(track.id);
      if (
        !isrc ||
        !version ||
        version.isrc ||
        version.mergedInto ||
        primaryIdById.get(track.id) !== track.id
      ) {
        return [];
      }
      return [
        {
          updateOne: {
            // Checked again on write: a merge since the read may have
            // merged it
            filter: {
              id: track.id,
              isrc: { $exists: false },
              mergedInto: { $exists: false },
            },
            update: { $set: { isrc } },
          },
        },
      ];
    },
  );
  if (updates.length === 0) {
    return;
  }
  try {
    await TrackModel.bulkWrite(updates, { ordered: false });
  } catch (error) {
    logger.warn("Could not store the ISRC of stored versions", error);
  }
};

// Search results and recently played items already hold full tracks and their
// album: asking Spotify for them again would only spend quota. A version of a
// song already stored counts under the primary version of that song, and is
// stored as one of its versions.
// The artists are asked with the client given, an import's for its own.
export const getTracksAlbumsArtists = async (
  userId: string,
  spotifyTracks: SpotifyTrack[],
  client: ArtistsClient = new SpotifyAPI(userId),
) => {
  const played = spotifyTracks.map((track) => ({
    id: track.id,
    isrc: isrcOf(track),
  }));
  const stored = await getStoredVersions(
    compact(played.map((version) => version.id)),
    [...new Set(compact(played.map((version) => version.isrc)))],
  );
  const { primaryIdById, newIds, mergedVersions } = resolveVersions(
    played,
    stored,
  );
  const primaryIdOf = (id: string) => primaryIdById.get(id) ?? id;
  await storeIsrcsOfStoredVersions(spotifyTracks, stored, primaryIdById);

  const toStore = new Set([...newIds, ...mergedVersions.keys()]);
  const missingTracks = uniqBy(
    spotifyTracks.filter((track) => toStore.has(track.id)),
    (track) => track.id,
  );

  if (missingTracks.length === 0) {
    logger.info("No missing tracks, passing...");
    return { tracks: [], albums: [], artists: [], primaryIdOf };
  }

  const tracks = toTracks(userId, missingTracks).map((track, index) => {
    const mergedInto = mergedVersions.get(track.id);
    if (mergedInto) {
      return { ...track, mergedInto };
    }
    const isrc = isrcOf(missingTracks[index]);
    return isrc ? { ...track, isrc } : track;
  });
  const relatedArtists = [...new Set(tracks.flatMap((e) => e.artists))];
  const relatedAlbums = uniqBy(
    missingTracks.map((track) => track.album),
    (album) => album.id,
  );

  const storedAlbums: Album[] = await AlbumModel.find({
    id: { $in: relatedAlbums.map((alb) => alb.id) },
  });
  const missingAlbums = relatedAlbums.filter(
    (alb) =>
      !storedAlbums.find((salb) => salb.id.toString() === alb.id.toString()),
  );

  const storedArtists: Artist[] = await ArtistModel.find({
    id: { $in: relatedArtists },
  });
  const missingArtistIds = relatedArtists.filter(
    (alb) =>
      !storedArtists.find((salb) => salb.id.toString() === alb.toString()),
  );

  const albums = toAlbums(userId, missingAlbums);
  const artists =
    missingArtistIds.length > 0
      ? await getArtistsOrIncomplete(
          userId,
          missingArtistIds,
          missingTracks,
          client,
        )
      : [];

  return { tracks, albums, artists, primaryIdOf };
};

export const DUPLICATE_KEY = 11000;

const insertIgnoringDuplicates = async (tracks: Track[]) => {
  try {
    await TrackModel.insertMany(tracks, { ordered: false });
  } catch (error) {
    const writeErrors = (error as { writeErrors?: { code?: number }[] })
      .writeErrors;
    const onlyDuplicates =
      (error as { code?: number }).code === DUPLICATE_KEY ||
      (writeErrors !== undefined &&
        writeErrors.every((writeError) => writeError.code === DUPLICATE_KEY));
    if (!onlyDuplicates) {
      throw error;
    }
  }
};

// An import and the polling can store the same song at once: the unique id
// refuses the second copy of a version, and the first one counts. A new
// version of a song the other one stored meanwhile is refused for its ISRC:
// stored without it, its listens still join a track, and the ISRC lookups
// find it a version to merge.
const insertTracks = async (tracks: Track[]) => {
  await insertIgnoringDuplicates(tracks);
  const stored = new Set(
    await TrackModel.distinct("id", {
      id: { $in: tracks.map((track) => track.id) },
    }),
  );
  const refused = tracks.filter((track) => !stored.has(track.id));
  if (refused.length > 0) {
    logger.warn(
      `${refused.length} tracks stored meanwhile under their ISRC, stored without it`,
    );
    await insertIgnoringDuplicates(
      refused.map(({ isrc: _isrc, ...track }) => track),
    );
  }
};

export async function storeTrackAlbumArtist({
  tracks,
  albums,
  artists,
}: {
  tracks?: Track[];
  albums?: Album[];
  artists?: Artist[];
}) {
  if (tracks) {
    await insertTracks(uniqBy(tracks, (item) => item.id));
  }
  // Another import or the details may have stored them meanwhile
  for (const album of uniqBy(albums ?? [], (item) => item.id)) {
    await createAlbumIfMissing(album);
  }
  for (const artist of uniqBy(artists ?? [], (item) => item.id)) {
    await createArtistIfMissing(artist);
  }
}

export async function storeIterationOfLoop(
  userId: string,
  iterationTimestamp: number,
  tracks: Track[],
  albums: Album[],
  artists: Artist[],
  listens: NewListen[],
) {
  await longWriteDbLock.lock();
  try {
    await storeTrackAlbumArtist({ tracks, albums, artists });

    await addListens(userId, listens);

    await storeInUser("_id", new mongoose.Types.ObjectId(userId), {
      lastTimestamp: iterationTimestamp,
    });
  } finally {
    longWriteDbLock.unlock();
  }
}
