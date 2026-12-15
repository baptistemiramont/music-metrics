import {
  addTrackIdsToUser,
  getTrackBySpotifyId,
  storeFirstListenedAtIfLess,
} from "../../database";
import {
  correctPlay,
  createAlbumIfMissing,
  createArtistIfMissing,
  createTrackIfMissing,
  findAlbumOfArtist,
  findListenedArtistByName,
  getStoredLocalPlays,
} from "../../database/queries/localFiles";
import { Infos } from "../../database/schemas/info";
import { Track } from "../../database/schemas/track";
import { User } from "../../database/schemas/user";
import {
  LocalFile,
  LocalPlay,
  matchStoredPlays,
  toLocalId,
  UNIDENTIFIED_LOCAL_ID,
} from "../localFiles";
import { logger } from "../logger";
import { minOfArray } from "../misc";

const UNKNOWN_ARTIST = "Unknown artist";
const UNKNOWN_ALBUM = "Unknown album";

async function createLocalArtist(id: string, name: string) {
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
  return id;
}

async function createLocalAlbum(id: string, name: string, artists: string[]) {
  await createAlbumIfMissing({
    id,
    name,
    album_type: "album",
    type: "album",
    artists,
    images: [],
  });
  return id;
}

// What a file does not tell goes under the unidentified artist or album, kept
// out of the rankings as the unidentified plays are.
const createUnidentified = async () => {
  await createLocalArtist(UNIDENTIFIED_LOCAL_ID, UNKNOWN_ARTIST);
  await createLocalAlbum(UNIDENTIFIED_LOCAL_ID, UNKNOWN_ALBUM, [
    UNIDENTIFIED_LOCAL_ID,
  ]);
  return UNIDENTIFIED_LOCAL_ID;
};

// The plays of a local file count for its artist on Spotify, when the user
// already listens to them there.
async function getArtistIds(userId: string, artist: string) {
  if (!artist) {
    return [await createUnidentified()];
  }
  const found = await findListenedArtistByName(userId, artist);
  if (found) {
    return [found.id];
  }
  const ids: string[] = [];
  for (const name of artist.split(", ")) {
    const known = await findListenedArtistByName(userId, name);
    ids.push(
      known?.id ?? (await createLocalArtist(toLocalId("artist", name), name)),
    );
  }
  return ids;
}

async function getAlbumId(album: string, artistIds: string[]) {
  if (!album) {
    return createUnidentified();
  }
  const [primaryArtistId = ""] = artistIds;
  const found = await findAlbumOfArtist(album, primaryArtistId);
  if (found) {
    return found.id;
  }
  return createLocalAlbum(
    toLocalId("album", primaryArtistId, album),
    album,
    artistIds,
  );
}

const getTrackId = (file: LocalFile | undefined) =>
  file
    ? toLocalId("track", file.artist, file.album, file.title)
    : UNIDENTIFIED_LOCAL_ID;

async function getOrCreateTrack(
  userId: string,
  file: LocalFile | undefined,
): Promise<Track> {
  const id = getTrackId(file);
  const stored = await getTrackBySpotifyId(id);
  if (stored) {
    return stored;
  }
  if (!file) {
    await createUnidentified();
    return createTrackIfMissing({
      id,
      name: "Unidentified local file",
      type: "track",
      is_local: true,
      duration_ms: 0,
      artists: [id],
      album: id,
    });
  }
  const artists = await getArtistIds(userId, file.artist);
  return createTrackIfMissing({
    id,
    name: file.title,
    type: "track",
    uri: file.uri,
    is_local: true,
    duration_ms: file.seconds * 1000,
    artists,
    album: await getAlbumId(file.album, artists),
  });
}

export async function storeLocalPlays(user: User, localPlays: LocalPlay[]) {
  const userId = user._id.toString();
  const { missing, corrections } = matchStoredPlays(
    localPlays.map((play) => ({ ...play, id: getTrackId(play.file) })),
    await getStoredLocalPlays(userId),
  );

  const tracks = new Map<string, Track>();
  const toInfo = async (
    play: (typeof missing)[number],
  ): Promise<Omit<Infos, "owner">> => {
    const track =
      tracks.get(play.id) ?? (await getOrCreateTrack(userId, play.file));
    tracks.set(play.id, track);
    const [primaryArtistId = ""] = track.artists;
    return {
      id: track.id,
      albumId: track.album,
      primaryArtistId,
      artistIds: [...track.artists],
      durationMs: play.msPlayed,
      played_at: play.playedAt,
      ...(user.settings.blacklistedArtists.includes(primaryArtistId)
        ? { blacklistedBy: "artist" }
        : {}),
    };
  };

  for (const { _id, play } of corrections) {
    await correctPlay(_id, await toInfo(play));
  }
  const infos: Omit<Infos, "owner">[] = [];
  for (const play of missing) {
    infos.push(await toInfo(play));
  }
  if (infos.length > 0) {
    await addTrackIdsToUser(userId, infos);
  }
  const first = minOfArray(infos, (info) => info.played_at.getTime());
  if (first) {
    await storeFirstListenedAtIfLess(userId, new Date(first.min));
  }

  const identified = localPlays.filter((play) => play.file).length;
  logger.info(
    `${localPlays.length} plays of local files, ${identified} of them identified: ${missing.length} added, ${corrections.length} corrected`,
  );
}
