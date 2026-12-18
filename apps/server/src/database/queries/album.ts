import { AlbumModel, InfosModel } from "../Models";
import { notRemoved } from "../schemas/info";
import { User } from "../schemas/user";
import { identified } from "./statsTools";

export const getAlbums = (albumsId: string[]) =>
  AlbumModel.find({ id: { $in: albumsId } });

export const searchAlbum = (str: string) =>
  AlbumModel.find({
    name: { $regex: new RegExp(str, "i") },
    ...identified(),
  }).populate("full_artists");

// A listen counts for the album it was played from: once its version is
// merged, the album of the primary version it points to can be another one.
const getAlbumInfos = (albumId: string) => [
  { $match: { albumId } },
  { $addFields: { albumInfos: { trackId: "$id", albumId: "$albumId" } } },
];

export const getFirstAndLastListenedAlbum = async (
  user: User,
  albumId: string,
) => {
  const res = await InfosModel.aggregate([
    { $match: { owner: user._id, albumId: albumId, ...notRemoved } },
    ...getAlbumInfos(albumId),
    { $sort: { played_at: 1 } },
    {
      $group: {
        _id: null,
        first: { $first: "$$ROOT" },
        last: { $last: "$$ROOT" },
      },
    },
    ...["first", "last"]
      .map((e) => [
        {
          $lookup: {
            from: "tracks",
            localField: `${e}.albumInfos.trackId`,
            foreignField: "id",
            as: `${e}.track`,
          },
        },
        { $unwind: `$${e}.track` },
      ])
      .flat(1),
  ]);
  return res[0];
};

export const getAlbumSongs = async (user: User, albumId: string) => {
  const res = await InfosModel.aggregate([
    { $match: { owner: user._id, albumId: albumId, ...notRemoved } },
    ...getAlbumInfos(albumId),
    { $group: { _id: "$id", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    {
      $lookup: {
        from: "tracks",
        localField: "_id",
        foreignField: "id",
        as: "track",
      },
    },
    { $unwind: "$track" },
  ]);
  return res;
};
