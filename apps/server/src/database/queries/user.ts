import { Types } from "mongoose";

import { MAX_MERGE_CHAIN } from "../../tools/versions";
import {
  AlbumModel,
  ArtistModel,
  InfosModel,
  TrackModel,
  UserModel,
} from "../Models";
import { notRemoved, removed } from "../schemas/info";
import { ShownListen } from "../schemas/types";
import { User } from "../schemas/user";
import { statsTimezone } from "./days";
import { monthOfListen } from "./eras";
import { direction, findNarrowing, ListOrder } from "./listOrder";
import { albumPlayedFrom } from "./statsTools";

export const getUserFromField = async <F extends keyof User>(
  field: F,
  value: User[F],
  includeTokens: boolean,
) =>
  UserModel.findOne(
    { [field]: value },
    includeTokens ? undefined : "-accessToken -refreshToken",
  );

export const getAllUsers = (includeTokens: boolean) =>
  UserModel.find({}, includeTokens ? undefined : "-accessToken -refreshToken");

export const createUser = (
  username: string,
  spotifyId: string,
  admin: boolean,
) =>
  UserModel.create({
    username,
    admin,
    spotifyId,
    accessToken: "",
    refreshToken: "",
    expiresIn: 0,
    // Set last timestamp to yesterday so that we already have a pull of tracks
    lastTimestamp: Date.now() - 1000 * 60 * 60 * 24,
    settings: {
      historyLine: false,
      preferredStatsPeriod: "month",
      nbElements: 10,
      metricUsed: "number",
      dateFormat: "default",
    },
  });

export const storeInUser = <F extends keyof User>(
  field: F,
  value: User[F],
  infos: Partial<User>,
) => UserModel.findOneAndUpdate({ [field]: value }, infos, { new: true });

export const storeFirstListenedAtIfLess = async (
  userId: string,
  playedAt: Date,
) => {
  const id = new Types.ObjectId(userId);
  const user = await getUserFromField("_id", id, false);
  if (
    user &&
    (!user.firstListenedAt ||
      playedAt.getTime() < user.firstListenedAt.getTime())
  ) {
    await storeInUser("_id", id, { firstListenedAt: playedAt });
  }
};

export const changeSetting = <F extends keyof User>(
  field: F,
  value: User[F],
  infos: Partial<User["settings"]>,
) => {
  const toSet: Record<string, any> = {};
  const toUnset: Record<string, any> = {};
  Object.keys(infos).forEach((key) => {
    const finalValue = infos[key as keyof typeof infos];
    if (finalValue === undefined) {
      toUnset[`settings.${key}`] = 1;
    } else {
      toSet[`settings.${key}`] = finalValue;
    }
  });
  return UserModel.findOneAndUpdate(
    { [field]: value },
    { $set: toSet, $unset: toUnset },
    { new: true },
  );
};

// The listens of the account of these songs played strictly between these
// dates, by time.
export const getListensOfSongsBetween = (
  userId: string,
  songIds: string[],
  start: Date,
  end: Date,
) =>
  InfosModel.find(
    {
      owner: userId,
      id: { $in: songIds },
      played_at: { $gt: start, $lt: end },
    },
    { id: 1, played_at: 1 },
  )
    .sort({ played_at: 1 })
    .lean();

export const getCloseTrackId = (
  userId: string,
  trackId: string,
  date: Date,
  secondsPlusMinus: number,
) =>
  getListensOfSongsBetween(
    userId,
    [trackId],
    new Date(date.getTime() - secondsPlusMinus * 1000),
    new Date(date.getTime() + secondsPlusMinus * 1000),
  );

export const getUserInfoCount = async (userId: string) => {
  return InfosModel.countDocuments({ owner: new Types.ObjectId(userId) });
};

// Among the listens the account did not remove: when it removed one of two
// copies of a play, deleting the other would leave the play counted nowhere.
export const getPossibleDuplicates = async (
  userId: string,
  secondsPlusMinus: number,
  count: number,
  offset: number,
) => {
  return InfosModel.aggregate([
    { $match: { owner: new Types.ObjectId(userId), ...notRemoved } },
    { $sort: { played_at: 1 } },
    { $skip: offset },
    { $limit: count },
    { $group: { _id: "$id", infos: { $push: "$$ROOT" } } },
    {
      $addFields: {
        a: {
          $reduce: {
            input: "$infos",
            initialValue: { duplicates: [] },
            in: {
              last: "$$this",
              duplicates: {
                $concatArrays: [
                  "$$value.duplicates",
                  {
                    $cond: {
                      if: {
                        $and: [
                          { $gt: ["$$value.last.played_at", null] },
                          {
                            $lt: [
                              {
                                $subtract: [
                                  "$$this.played_at",
                                  "$$value.last.played_at",
                                ],
                              },
                              secondsPlusMinus * 1000,
                            ],
                          },
                        ],
                      },
                      then: [
                        [
                          "$$value.last",
                          "$$this",
                          {
                            $subtract: [
                              "$$this.played_at",
                              "$$value.last.played_at",
                            ],
                          },
                        ],
                      ],
                      else: [],
                    },
                  },
                ],
              },
            },
          },
        },
      },
    },
    {
      $project: {
        duplicates: "$a.duplicates",
        hasDuplicates: {
          $cond: [{ $gt: [{ $size: "$a.duplicates" }, 0] }, true, false],
        },
      },
    },
    { $match: { hasDuplicates: true } },
  ]);
};

// A history sorted by the date of its listens or the time they lasted.
type HistoryOrder = ListOrder<"date" | "duration">;

const latestFirst: HistoryOrder = { sort: "date", order: "desc" };

// The sort stage of a history: listens that lasted as long, the latest first.
const sortedBy = ({
  sort,
  order,
}: Pick<HistoryOrder, "sort" | "order">): Record<string, 1 | -1> =>
  sort === "duration"
    ? { durationMs: direction(order), played_at: -1 }
    : { played_at: direction(order) };

// The stages that give a page of listens from the offset on, each with its
// song, the album it was played from and the artists of the song.
const pageOfListens = (offset: number, number: number) => [
  {
    $lookup: {
      from: "tracks",
      localField: "id",
      foreignField: "id",
      as: "track",
    },
  },
  { $unwind: "$track" },
  { $skip: offset },
  { $limit: number },
  ...albumPlayedFrom("albumId", "track.album"),
  {
    $lookup: {
      from: "artists",
      localField: "track.artists",
      foreignField: "id",
      as: "track.full_artists",
    },
  },
];

// The listens of the account, sorted by a column and narrowed to the songs
// searched for and to a genre, from the offset on.
export const getSongs = async (
  userId: string,
  offset: number,
  number: number,
  inter?: { start: Date; end: Date },
  { sort, order, search, genre }: HistoryOrder = latestFirst,
) => {
  const [hits, genreArtists] = await findNarrowing({ search, genre });

  return InfosModel.aggregate<ShownListen>([
    {
      $match: {
        owner: new Types.ObjectId(userId),
        ...(inter
          ? { played_at: { $gt: inter.start, $lt: inter.end } }
          : undefined),
        blacklistedBy: { $exists: 0 },
        // The album a listen is found by is the one its row shows: the album
        // it was played from.
        ...(hits
          ? {
              $or: [
                { id: { $in: hits.songs } },
                { albumId: { $in: hits.albums } },
              ],
            }
          : undefined),
        // A listen is of the genres of the main artist of its song.
        ...(genreArtists
          ? { primaryArtistId: { $in: genreArtists } }
          : undefined),
      },
    },
    { $sort: sortedBy({ sort, order }) },
    ...pageOfListens(offset, number),
  ]);
};

// A page of the listens of an artist, an album or a song: from the offset on,
// in the order asked, and of one month only when one is, "YYYY-MM" in the
// stats timezone as their timeline counts its months.
export interface ItemListensPage extends Pick<HistoryOrder, "sort" | "order"> {
  offset: number;
  number: number;
  month?: string;
}

// The page of the listens of an item, the ones its match stage keeps.
export const getItemListens = (
  user: User,
  itemMatch: { $match: object },
  { offset, number, month, ...order }: ItemListensPage,
) =>
  InfosModel.aggregate<ShownListen>([
    itemMatch,
    ...(month
      ? [
          {
            $match: {
              $expr: { $eq: [monthOfListen(statsTimezone(user)), month] },
            },
          },
        ]
      : []),
    { $sort: sortedBy(order) },
    ...pageOfListens(offset, number),
  ]);

// The listens the account removed, the latest first, from the offset on.
export const getRemovedListens = (
  userId: string,
  offset: number,
  number: number,
) =>
  InfosModel.aggregate<ShownListen>([
    { $match: { owner: new Types.ObjectId(userId), ...removed } },
    { $sort: { played_at: -1 } },
    ...pageOfListens(offset, number),
  ]);

export const countRemovedListens = (userId: string) =>
  InfosModel.countDocuments({ owner: new Types.ObjectId(userId), ...removed });

export const getUserCount = () => UserModel.countDocuments();
export const getUser = (nb: number) =>
  UserModel.find().sort({ _id: "asc" }).skip(nb).limit(1);

export const deleteAllInfosFromUserId = (userId: string) =>
  InfosModel.deleteMany({ owner: userId });
export const deleteUser = (userId: string) =>
  UserModel.findByIdAndDelete(userId);

export const deleteAllOrphanTracks = async () => {
  // A merged version has no listens of its own, and keeps its listened album
  // and the song it counts for: it goes with its primary version only.
  const tracks = await TrackModel.aggregate<{ _id: unknown; id: string }>([
    { $match: { mergedInto: { $exists: false } } },
    {
      $lookup: {
        as: "infos",
        from: "infos",
        localField: "id",
        foreignField: "id",
      },
    },
    { $match: { $expr: { $eq: [{ $size: "$infos" }, 0] } } },
    { $project: { id: 1 } },
  ]);
  let deletedIds = tracks.map((tr) => tr.id);
  for (
    let step = 0;
    step < MAX_MERGE_CHAIN && deletedIds.length > 0;
    step += 1
  ) {
    const versions = await TrackModel.find(
      { mergedInto: { $in: deletedIds } },
      { id: 1 },
    ).lean();
    tracks.push(...versions);
    deletedIds = versions.map((version) => version.id);
  }

  const tracksToDelete = tracks.map((tr) => tr._id);
  await TrackModel.deleteMany({ _id: { $in: tracksToDelete } });

  const albums = await AlbumModel.aggregate([
    {
      $lookup: {
        as: "tracks",
        from: "tracks",
        localField: "id",
        foreignField: "album",
      },
    },
    { $match: { $expr: { $eq: [{ $size: "$tracks" }, 0] } } },
  ]);

  const albumsToDelete = albums.map((alb) => alb._id);
  await AlbumModel.deleteMany({ _id: { $in: albumsToDelete } });

  const artists = await ArtistModel.aggregate([
    {
      $lookup: {
        as: "albums",
        from: "albums",
        localField: "id",
        foreignField: "artists",
      },
    },
    {
      $lookup: {
        as: "tracks",
        from: "tracks",
        localField: "id",
        foreignField: "artists",
      },
    },
    {
      $match: {
        $expr: {
          $and: [
            { $eq: [{ $size: "$albums" }, 0] },
            { $eq: [{ $size: "$tracks" }, 0] },
          ],
        },
      },
    },
  ]);

  const artistsToDelete = artists.map((art) => art._id);
  await ArtistModel.deleteMany({ _id: { $in: artistsToDelete } });

  return { tracksToDelete, albumsToDelete, artistsToDelete };
};

export const getFirstInfo = async (userId: string) => {
  const infos = await InfosModel.find({ owner: userId })
    .sort({ played_at: "asc" })
    .limit(1);
  return infos[0];
};

export const getAllAdmins = () => UserModel.find({ admin: true });

export const setUserAdmin = (userId: string, admin: boolean) =>
  UserModel.findByIdAndUpdate(userId, { admin });

export const setUserPublicToken = (userId: string, token: string | null) =>
  UserModel.findByIdAndUpdate(userId, { publicToken: token });

export const setUserBannedArtists = (userId: string, artistIds: string[]) =>
  UserModel.findByIdAndUpdate(userId, { bannedArtists: artistIds });

export const deleteInfos = (infoIds: string[]) =>
  InfosModel.deleteMany({
    _id: { $in: infoIds.map((id) => new Types.ObjectId(id)) },
  });
