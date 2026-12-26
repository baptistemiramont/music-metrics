import {
  AlbumModel,
  ArtistModel,
  InfosModel,
  TrackModel,
  UserModel,
} from "../Models";
import { isAwaitedId } from "../../tools/awaitedDetails";
import { Track } from "../schemas/track";
import { markListensOfArtist } from "./listens";

const awaited = { detailsAwaited: { $exists: true } };

// The versions an import stored whose details Spotify is still to give, those
// listened to last first.
export const getAwaitedVersions = (max: number) =>
  TrackModel.find(awaited).sort({ detailsAwaited: -1 }).limit(max).lean();

// What the imports left to ask Spotify for: versions, and images of artists.
export const countAwaited = async () => {
  const [versions, artists] = await Promise.all([
    TrackModel.countDocuments(awaited),
    ArtistModel.countDocuments({ incomplete: true }),
  ]);
  return { versions, artists };
};

// An older import never puts a version back in the queue.
export const awaitSince = (id: string, lastPlayedAt: Date) =>
  TrackModel.updateOne(
    { id, ...awaited },
    { $max: { detailsAwaited: lastPlayedAt } },
  );

export const storeDetails = (id: string, details: Partial<Track>) =>
  TrackModel.updateOne(
    { id },
    { $set: details, $unset: { detailsAwaited: 1 } },
  );

export const stopAwaiting = (id: string) =>
  TrackModel.updateOne({ id }, { $unset: { detailsAwaited: 1 } });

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
