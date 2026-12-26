import { weeksOf } from "../../tools/stretches";
import { primaryIdOf } from "../../tools/versions";
import { AlbumModel, InfosModel } from "../Models";
import { TracklistVersion } from "../schemas/album";
import { notRemoved } from "../schemas/info";
import { FirstLastListen, StoredArtist, StoredTrack } from "../schemas/types";
import { User } from "../schemas/user";
import { weekStartsOn } from "./days";
import { identified } from "./statsTools";
import { timelineOf } from "./timeline";
import { getStoredVersions } from "./track";
import { getItemListens, ItemListensPage } from "./user";

export const getAlbums = (albumsId: string[]) =>
  AlbumModel.find({ id: { $in: albumsId } });

export const searchAlbum = (str: string) =>
  AlbumModel.find({
    name: { $regex: new RegExp(str, "i") },
    ...identified(),
  }).populate<{ full_artists: StoredArtist[] }>("full_artists");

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
  const res = await InfosModel.aggregate<FirstLastListen<StoredTrack>>([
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

// Whether Spotify listed the tracklist of an album
export const hasTracklist = async (albumId: string) =>
  (await AlbumModel.exists({ id: albumId, tracklist: { $exists: true } })) !==
  null;

export const storeTracklist = (
  albumId: string,
  tracklist: TracklistVersion[],
) => AlbumModel.updateOne({ id: albumId }, { $set: { tracklist } });

// The primary versions of the songs of an album: those of the versions on its
// tracklist, by the version when it is stored, else by its ISRC, and those
// played from the album, all of them while Spotify has not listed its
// tracklist. Listens point to the primary version of their song.
const getSongIdsOfAlbum = async (user: User, albumId: string) => {
  const [album] = await AlbumModel.find({ id: albumId }, { tracklist: 1 });
  const tracklist = album?.tracklist ?? [];
  const [stored, played] = await Promise.all([
    getStoredVersions(
      tracklist.map(({ id }) => id),
      tracklist.flatMap(({ isrc }) => (isrc ? [isrc] : [])),
    ),
    InfosModel.distinct("id", { owner: user._id, albumId, ...notRemoved }),
  ]);
  const storedById = new Map(stored.map((version) => [version.id, version]));
  const listed = stored.map((version) => primaryIdOf(version, storedById));
  return [...new Set([...listed, ...played])];
};

// Each song of an album counts all its listens, wherever they were played
// from, and those played from the album apart.
export const getAlbumSongs = async (user: User, albumId: string) => {
  const songs = await getSongIdsOfAlbum(user, albumId);
  const res = await InfosModel.aggregate<{
    _id: string;
    count: number;
    fromAlbum: number;
    track: StoredTrack;
  }>([
    { $match: { owner: user._id, id: { $in: songs }, ...notRemoved } },
    {
      $group: {
        _id: "$id",
        count: { $sum: 1 },
        fromAlbum: { $sum: { $cond: [{ $eq: ["$albumId", albumId] }, 1, 0] } },
      },
    },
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

// The listens of an album on its page: those played from it but the removed
// ones.
const listensOf = (user: User, albumId: string) => ({
  $match: { owner: user._id, albumId, ...notRemoved },
});

// A page of the listens of an album, as its page counts them
export const getAlbumListens = (
  user: User,
  albumId: string,
  page: ItemListensPage,
) => getItemListens(user, listensOf(user, albumId), page);

// How an album was listened to over its whole history, like the rest of its
// page: the listens played from it but the removed ones, and its weeks.
export const getAlbumTimeline = async (
  user: User,
  albumId: string,
  now: Date,
) => {
  const timeline = await timelineOf(user, listensOf(user, albumId), now);
  if (!timeline) {
    return null;
  }
  const { days, ...counts } = timeline;
  return { ...counts, weeks: weeksOf(days, counts.today, weekStartsOn(user)) };
};
