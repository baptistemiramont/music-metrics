import { Types } from "mongoose";

import { LOCAL_ID, toLocalId, UNTITLED } from "../../tools/localFiles";
import { AlbumModel, ArtistModel, InfosModel, TrackModel } from "../Models";
import { Album } from "../schemas/album";
import { Artist } from "../schemas/artist";
import { Infos, unsetEmptyBlacklistedBy } from "../schemas/info";
import { Track } from "../schemas/track";

// The plays of local files, and the ones stored under a homonym of their
// missing title, which the search of Spotify used to find. Only the plays at
// the time of a local one are taken for them.
export const getStoredLocalPlays = async (userId: string) => {
  const homonyms = await TrackModel.find({ name: UNTITLED.trackName });
  return InfosModel.find({
    owner: new Types.ObjectId(userId),
    $or: [{ id: LOCAL_ID }, { id: { $in: homonyms.map((track) => track.id) } }],
  });
};

// A play is blocked by its artist or not by what it is set to, never by what
// it was. A play the account removed stays removed.
const toPlayUpdate = <Info extends Pick<Infos, "blacklistedBy">>({
  blacklistedBy = [],
  ...info
}: Info) => [
  {
    $set: {
      ...Object.fromEntries(
        Object.entries(info).map(([key, value]) => [key, { $literal: value }]),
      ),
      blacklistedBy: {
        $setUnion: [
          { $setDifference: [{ $ifNull: ["$blacklistedBy", []] }, ["artist"]] },
          blacklistedBy,
        ],
      },
    },
  },
  unsetEmptyBlacklistedBy,
];

export const correctPlay = (
  infoId: Types.ObjectId,
  info: Omit<Infos, "owner">,
) =>
  InfosModel.updateOne({ _id: infoId }, toPlayUpdate(info), {
    updatePipeline: true,
  });

// The artist of Spotify with this name that the user listens to there, main or
// featured, the most listened when several have it: the others may be
// homonyms. The local files linked to an artist do not make them listened to
// there.
export const findListenedArtistByName = async (
  userId: string,
  name: string,
) => {
  const artists = await ArtistModel.find({ name, id: { $not: LOCAL_ID } });
  if (artists.length === 0) {
    return undefined;
  }
  const ids = artists.map((artist) => artist.id);
  const [mostListened] = await InfosModel.aggregate<{ _id: string }>([
    {
      $match: {
        owner: new Types.ObjectId(userId),
        id: { $not: LOCAL_ID },
        artistIds: { $in: ids },
      },
    },
    { $unwind: "$artistIds" },
    { $match: { artistIds: { $in: ids } } },
    { $sortByCount: "$artistIds" },
    { $limit: 1 },
  ]);
  return artists.find((artist) => artist.id === mostListened?._id);
};

export const findAlbumOfArtist = (name: string, artistId: string) =>
  AlbumModel.findOne({ name, artists: artistId, id: { $not: LOCAL_ID } });

export const createArtistIfMissing = (artist: Artist) =>
  ArtistModel.updateOne(
    { id: artist.id },
    { $setOnInsert: artist },
    { upsert: true },
  );

export const createAlbumIfMissing = (album: Partial<Album> & { id: string }) =>
  AlbumModel.updateOne(
    { id: album.id },
    { $setOnInsert: album },
    { upsert: true },
  );

// Two imports may create the same local file at once.
export const createTrackIfMissing = async (
  track: Partial<Track> & { id: string },
) => {
  await TrackModel.updateOne(
    { id: track.id },
    { $setOnInsert: track },
    { upsert: true },
  );
  return TrackModel.findOne({ id: track.id }).orFail();
};

// The Spotify artists that the local artists of these names are linked to.
export const getLinksOf = async (names: string[]) => {
  const linked = await ArtistModel.find({
    id: { $in: names.map((name) => toLocalId("artist", name)) },
    linkedTo: { $exists: true },
  });
  return new Map(linked.map(({ name, linkedTo }) => [name, linkedTo ?? ""]));
};

export const setLinkOf = (localArtistId: string, artistId: string) =>
  ArtistModel.updateOne(
    { id: localArtistId },
    { $set: { linkedTo: artistId } },
  );

export const removeLinkOf = (localArtistId: string) =>
  ArtistModel.updateOne({ id: localArtistId }, { $unset: { linkedTo: 1 } });

export const getArtistsLinkedTo = (artistId: string) =>
  ArtistModel.find({ linkedTo: artistId });

// The tracks of the local files, whoever listened to them: the unidentified
// one aside, which has no URI.
export const getLocalTracks = () =>
  TrackModel.find({ id: LOCAL_ID, uri: { $exists: true } });

export const setCreditsOfTrack = (
  id: string,
  { artists, album }: Pick<Track, "artists" | "album">,
) => TrackModel.updateOne({ id }, { $set: { artists, album } });

export const setCreditsOfPlays = (
  userId: string,
  trackId: string,
  credits: Pick<
    Infos,
    "albumId" | "primaryArtistId" | "artistIds" | "blacklistedBy"
  >,
) =>
  InfosModel.updateMany(
    { owner: new Types.ObjectId(userId), id: trackId },
    toPlayUpdate(credits),
    { updatePipeline: true },
  );
