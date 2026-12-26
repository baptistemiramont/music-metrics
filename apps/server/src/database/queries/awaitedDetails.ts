import {
  AlbumModel,
  ArtistModel,
  InfosModel,
  TrackModel,
  UserModel,
} from "../Models";
import { isAwaitedId } from "../../tools/awaitedDetails";
import { Track } from "../schemas/track";
import { User } from "../schemas/user";
import { markListensOfArtist } from "./listens";

const awaited = { detailsAwaited: { $exists: true } };
const toSearch = { ...awaited, notFoundBySearch: { $exists: false } };
const noLongerAwaited = { detailsAwaited: 1, notFoundBySearch: 1 } as const;
const lastListenedFirst = { detailsAwaited: -1 } as const;

// The versions an import stored whose details Spotify is still to give, those
// listened to last first.
export const getAwaitedVersions = (max: number) =>
  TrackModel.find(awaited).sort(lastListenedFirst).limit(max).lean();

// The one the search is to look for next.
export const getVersionToSearch = () =>
  TrackModel.findOne(toSearch).sort(lastListenedFirst).lean();

// Changes nothing to one whose details the search gave.
export const markSearched = (id: string) =>
  TrackModel.updateOne({ id, ...awaited }, { notFoundBySearch: true });

// What the imports left to ask Spotify for: versions, and images of artists.
export const countAwaited = async () => {
  const [versions, artists] = await Promise.all([
    TrackModel.countDocuments(awaited),
    ArtistModel.countDocuments({ incomplete: true }),
  ]);
  return { versions, artists };
};

// The listens of the account that count, and those of them whose version has
// its details.
export const countCompletedListens = async (user: User) => {
  const counted = { owner: user._id, blacklistedBy: { $exists: false } };
  const ids = await TrackModel.distinct("id", awaited);
  const [total, left] = await Promise.all([
    InfosModel.countDocuments(counted),
    InfosModel.countDocuments({ ...counted, id: { $in: ids } }),
  ]);
  return { total, completed: total - left };
};

// When the version asked for next was last listened to. Those the search did
// not find wait behind it for their id to be asked.
export const getReachedAt = async () => {
  const next =
    (await getVersionToSearch()) ?? (await getAwaitedVersions(1)).at(0);
  return next?.detailsAwaited;
};

// An older import never puts a version back in the queue.
export const awaitSince = (id: string, lastPlayedAt: Date) =>
  TrackModel.updateOne(
    { id, ...awaited },
    { $max: { detailsAwaited: lastPlayedAt } },
  );

export const storeDetails = (id: string, details: Partial<Track>) =>
  TrackModel.updateOne({ id }, { $set: details, $unset: noLongerAwaited });

export const stopAwaiting = (id: string) =>
  TrackModel.updateOne({ id }, { $unset: noLongerAwaited });

// Spotify told which artist this name stood for: all it was credited with is
// theirs. A homonym is told apart when the details of its versions come.
export const replaceAwaitedArtist = async (
  awaitedId: string,
  artistId: string,
) => {
  const inArtists = [
    { artists: awaitedId },
    { "artists.$": artistId },
  ] as const;
  await TrackModel.updateMany(...inArtists);
  await AlbumModel.updateMany(...inArtists);
  await InfosModel.updateMany(
    { artistIds: awaitedId },
    { "artistIds.$": artistId },
  );
  await InfosModel.updateMany(
    { primaryArtistId: awaitedId },
    { primaryArtistId: artistId },
  );
  await UserModel.updateMany(
    { "settings.blacklistedArtists": awaitedId },
    { "settings.blacklistedArtists.$": artistId },
  );
  for (const { _id } of await UserModel.find(
    { "settings.blacklistedArtists": artistId },
    { _id: 1 },
  )) {
    await markListensOfArtist(_id.toString(), artistId, true);
  }
  await ArtistModel.deleteOne({ id: awaitedId });
};

export const replaceAwaitedAlbum = async (
  awaitedId: string,
  albumId: string,
) => {
  await TrackModel.updateMany({ album: awaitedId }, { album: albumId });
  await InfosModel.updateMany({ albumId: awaitedId }, { albumId });
  await AlbumModel.deleteOne({ id: awaitedId });
};

export const getNamesOfAwaited = async (albumId: string, artistId: string) => {
  const [album, artist] = await Promise.all([
    AlbumModel.findOne({ id: albumId }, { name: 1 }).lean(),
    ArtistModel.findOne({ id: artistId }, { name: 1 }).lean(),
  ]);
  return { album: album?.name, artist: artist?.name };
};

export const getAwaitedVersion = (id: string) =>
  TrackModel.findOne({ id, ...awaited }).lean();

// The album and the artist this version was stored under, once no other
// version is.
export const deleteUnusedAwaited = async ({ album, artists }: Track) => {
  if (isAwaitedId(album) && !(await TrackModel.exists({ album }))) {
    await AlbumModel.deleteOne({ id: album });
  }
  for (const id of artists.filter(isAwaitedId)) {
    if (!(await TrackModel.exists({ artists: id }))) {
      await ArtistModel.deleteOne({ id });
    }
  }
};
