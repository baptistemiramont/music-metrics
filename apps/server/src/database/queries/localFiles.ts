import { Types } from "mongoose";

import { LOCAL_ID, UNTITLED } from "../../tools/localFiles";
import { AlbumModel, ArtistModel, InfosModel, TrackModel } from "../Models";
import { Album } from "../schemas/album";
import { Artist } from "../schemas/artist";
import { Infos } from "../schemas/info";
import { Track } from "../schemas/track";

// The plays of local files, and the ones stored under a homonym of their
// missing title, which the search of Spotify used to find. Only the plays at
// the time of a local one are taken for them.
export const getStoredLocalPlays = async (userId: string) => {
  const homonyms = await TrackModel.find({ name: UNTITLED.trackName });
  return InfosModel.find({
    owner: new Types.ObjectId(userId),
    $or: [
      { id: LOCAL_ID },
      { id: { $in: homonyms.map((track) => track.id) } },
    ],
  });
};

export const correctPlay = (
  infoId: Types.ObjectId,
  { blacklistedBy, ...info }: Omit<Infos, "owner">,
) =>
  InfosModel.updateOne(
    { _id: infoId },
    blacklistedBy
      ? { $set: { ...info, blacklistedBy } }
      : { $set: info, $unset: { blacklistedBy: 1 } },
  );

// The artist of Spotify with this name that the user listens to, the most
// listened when several have it: the others may be homonyms.
export const findListenedArtistByName = async (
  userId: string,
  name: string,
) => {
  const artists = await ArtistModel.find({ name, id: { $not: LOCAL_ID } });
  if (artists.length === 0) {
    return undefined;
  }
  const [mostListened] = await InfosModel.aggregate<{ _id: string }>([
    {
      $match: {
        owner: new Types.ObjectId(userId),
        primaryArtistId: { $in: artists.map((artist) => artist.id) },
      },
    },
    { $sortByCount: "$primaryArtistId" },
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
