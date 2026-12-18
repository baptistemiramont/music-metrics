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
  getLinksOf,
  getLocalTracks,
  getStoredLocalPlays,
  removeLinkOf,
  setCreditsOfPlays,
  setCreditsOfTrack,
  setLinkOf,
} from "../../database/queries/localFiles";
import { Artist } from "../../database/schemas/artist";
import { Infos } from "../../database/schemas/info";
import { Track } from "../../database/schemas/track";
import { User } from "../../database/schemas/user";
import {
  artistNamesOf,
  getArtistsOfFile,
  isLocalId,
  LocalFile,
  LocalPlay,
  matchStoredPlays,
  readUri,
  toLocalId,
  UNIDENTIFIED_LOCAL_ID,
} from "../localFiles";
import { logger } from "../logger";
import { minOfArray } from "../arrays";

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
// already listens to them there or linked its local artist to them.
async function getArtistIds(userId: string, tag: string) {
  const names = tag ? [...new Set([tag, ...artistNamesOf(tag)])] : [];
  const listened = new Map<string, string>();
  for (const name of names) {
    const found = await findListenedArtistByName(userId, name);
    if (found) {
      listened.set(name, found.id);
    }
  }
  const artists = getArtistsOfFile(tag, listened, await getLinksOf(names));
  for (const { id, name } of artists) {
    if (id === UNIDENTIFIED_LOCAL_ID) {
      await createUnidentified();
    } else if (isLocalId(id)) {
      await createLocalArtist(id, name);
    }
  }
  return artists.map(({ id }) => id);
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

// The album and the artists the plays of a track are credited to.
const creditsOf = (
  user: User,
  { artists, album }: Pick<Track, "artists" | "album">,
) => {
  const [primaryArtistId = ""] = artists;
  return {
    albumId: album,
    primaryArtistId,
    artistIds: [...artists],
    ...(user.settings.blacklistedArtists.includes(primaryArtistId)
      ? { blacklistedBy: ["artist" as const] }
      : {}),
  };
};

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
    return {
      id: track.id,
      ...creditsOf(user, track),
      durationMs: play.msPlayed,
      played_at: play.playedAt,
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

// Credits the files of a local artist as an import would now: on their tracks,
// which every user shares, and on the plays of this user only.
async function recreditFilesOf(user: User, localArtist: Artist) {
  const userId = user._id.toString();
  for (const track of await getLocalTracks()) {
    const file = readUri(track.uri);
    if (!file || !artistNamesOf(file.artist).includes(localArtist.name)) {
      continue;
    }
    const artists = await getArtistIds(userId, file.artist);
    const credits = { artists, album: await getAlbumId(file.album, artists) };
    await setCreditsOfTrack(track.id, credits);
    await setCreditsOfPlays(userId, track.id, creditsOf(user, credits));
  }
}

// The files of the local artist count for this Spotify artist from now on.
export async function linkLocalArtist(
  user: User,
  localArtist: Artist,
  artistId: string,
) {
  await setLinkOf(localArtist.id, artistId);
  await recreditFilesOf(user, localArtist);
}

// The files of the local artist count where an import puts them again.
export async function unlinkLocalArtist(user: User, localArtist: Artist) {
  await removeLinkOf(localArtist.id);
  await recreditFilesOf(user, localArtist);
}
