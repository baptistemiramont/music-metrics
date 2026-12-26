import { Step, Timesplit } from "@music-metrics/contract";
import { PipelineStage } from "mongoose";

import { InfosModel } from "../Models";
import { StoredArtist, TrackWithAlbum } from "../schemas/types";
import { User } from "../schemas/user";
import { ItemType } from "./itemType";
import {
  basicMatch,
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  getTrackSumType,
  identifiedMatch,
  rankedCreditedArtists,
  sortByTimeSplit,
  yearOf,
} from "./statsTools";

// The counts of the items of a slice of the period, in their order
interface StepCounts extends Step {
  counts: number[];
}

// How the top of each slice of the period gives its items.
interface TimesplitTop {
  // The field of a slice that holds its items.
  itemsField: string;
  // What each row of an item adds to its count.
  count: number | string;
  // The stages that complete an item.
  details: PipelineStage[];
}

// The items listened to most in each slice of the period, as many as the
// account asks for, each with its count.
const getTopPerTimesplit = <Top>(
  itemType: ItemType,
  { itemsField, count, details }: TimesplitTop,
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit,
) =>
  InfosModel.aggregate<Top & StepCounts>([
    ...basicMatch(user._id, start, end),
    ...itemType.rows,
    {
      $match: { [itemType.field.slice(1)]: { $nin: itemType.unranked(user) } },
    },
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        item: itemType.field,
        durationMs: 1,
      },
    },
    {
      $group: {
        _id: { ...getGroupingByTimeSplit(timeSplit), item: "$item" },
        count: { $sum: count },
      },
    },
    { $sort: { count: -1, "_id.item": 1 } },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit, "_id"),
        items: { $push: "$_id.item" },
        counts: { $push: "$count" },
      },
    },
    {
      $project: {
        _id: 1,
        items: { $slice: ["$items", user.settings.nbElements] },
        counts: { $slice: ["$counts", user.settings.nbElements] },
      },
    },
    { $unwind: { path: "$items", includeArrayIndex: "rank" } },
    {
      $lookup: {
        from: itemType.collection,
        localField: "items",
        foreignField: "id",
        as: "item",
      },
    },
    { $unwind: "$item" },
    ...details,
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit, "_id"),
        [itemsField]: { $push: "$item" },
        counts: { $push: { $arrayElemAt: ["$counts", "$rank"] } },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);

export const getMostListenedSongs = (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.hour,
) =>
  getTopPerTimesplit<{ tracks: TrackWithAlbum[] }>(
    ItemType.track,
    {
      itemsField: "tracks",
      // A song counts its listens, whatever the metric of the account.
      count: 1,
      details: [
        {
          $lookup: {
            from: "albums",
            localField: "item.album",
            foreignField: "id",
            as: "item.album",
          },
        },
        { $unwind: "$item.album" },
      ],
    },
    user,
    start,
    end,
    timeSplit,
  );

export const getMostListenedArtist = (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.hour,
) =>
  getTopPerTimesplit<{ artists: StoredArtist[] }>(
    ItemType.artist,
    {
      itemsField: "artists",
      count: getTrackSumType(user, "$durationMs"),
      details: [],
    },
    user,
    start,
    end,
    timeSplit,
  );

export const getSongsPer = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.day,
) => {
  const res = await InfosModel.aggregate<
    Step & { count: number; differents: number }
  >([
    ...basicMatch(user._id, start, end),
    {
      $project: { ...getGroupByDateProjection(user.settings.timezone), id: 1 },
    },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit),
        count: { $sum: 1 },
        differents: { $addToSet: "$id" },
      },
    },
    { $unwind: "$differents" },
    {
      $group: {
        _id: "$_id",
        count: { $first: "$count" },
        differents: { $sum: 1 },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);
  return res;
};

export const getTimePer = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.day,
) => {
  const res = await InfosModel.aggregate<Step & { count: number }>([
    ...basicMatch(user._id, start, end),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        durationMs: 1,
        id: 1,
      },
    },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit),
        count: { $sum: "$durationMs" },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);
  return res;
};

export const albumDateRatio = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.day,
) => {
  // infos already carries `albumId`, so the per-play `tracks` lookup is
  // unnecessary. Group by (timeBucket, albumId) first to collapse repeat
  // plays into a single row, then look the album up once per unique row.
  const res = await InfosModel.aggregate<
    Step & { count: number; totalYear: number }
  >([
    ...basicMatch(user._id, start, end),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        albumId: 1,
      },
    },
    {
      $group: {
        _id: { ...getGroupingByTimeSplit(timeSplit), albumId: "$albumId" },
        plays: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: "albums",
        localField: "_id.albumId",
        foreignField: "id",
        as: "album",
      },
    },
    { $unwind: "$album" },
    // The albums of local files have no release date, and Spotify dates some
    // 0000: their listens stay out of the average.
    { $set: { releasedIn: yearOf("$album.release_date") } },
    { $match: { releasedIn: { $ne: null } } },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit, "_id"),
        totalYear: { $sum: { $multiply: ["$plays", "$releasedIn"] } },
        count: { $sum: "$plays" },
      },
    },
    {
      $project: {
        _id: 1,
        totalYear: { $divide: ["$totalYear", "$count"] },
        count: 1,
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);

  return res;
};

export const featRatio = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit,
) => {
  // infos already carries `artistIds`, so the per-play `tracks` lookup is
  // unnecessary — compute the artist count from the denormalized field.
  const res = await InfosModel.aggregate<
    Step &
      Record<1 | 2 | 3 | 4 | 5 | "count" | "totalPeople" | "average", number>
  >([
    ...basicMatch(user._id, start, end),
    identifiedMatch("primaryArtistId"),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        artistsSize: { $size: { $ifNull: ["$artistIds", []] } },
      },
    },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit),
        1: {
          $sum: {
            $cond: { if: { $eq: ["$artistsSize", 1] }, then: 1, else: 0 },
          },
        },
        2: {
          $sum: {
            $cond: { if: { $eq: ["$artistsSize", 2] }, then: 1, else: 0 },
          },
        },
        3: {
          $sum: {
            $cond: { if: { $eq: ["$artistsSize", 3] }, then: 1, else: 0 },
          },
        },
        4: {
          $sum: {
            $cond: { if: { $eq: ["$artistsSize", 4] }, then: 1, else: 0 },
          },
        },
        5: {
          $sum: {
            $cond: { if: { $eq: ["$artistsSize", 5] }, then: 1, else: 0 },
          },
        },
        totalPeople: { $sum: "$artistsSize" },
        count: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 1,
        1: 1,
        2: 1,
        3: 1,
        4: 1,
        5: 1,
        count: 1,
        totalPeople: 1,
        average: { $divide: ["$totalPeople", "$count"] },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);
  return res;
};

export const differentArtistsPer = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit = Timesplit.day,
) => {
  const res = await InfosModel.aggregate<
    StepCounts & { artists: StoredArtist[]; differents: number }
  >([
    ...basicMatch(user._id, start, end),
    ...rankedCreditedArtists(user),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        artistIds: 1,
        durationMs: 1,
        id: 1,
      },
    },
    {
      $group: {
        _id: { ...getGroupingByTimeSplit(timeSplit), artistId: "$artistIds" },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1, "_id.artistId": 1 } },
    {
      $lookup: {
        from: "artists",
        localField: "_id.artistId",
        foreignField: "id",
        as: "artist",
      },
    },
    { $unwind: "$artist" },
    {
      $group: {
        _id: getGroupingByTimeSplit(timeSplit, "_id"),
        artists: { $push: "$artist" },
        differents: { $sum: 1 },
        counts: { $push: "$count" },
      },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);

  return res;
};

export const getDayRepartition = async (user: User, start: Date, end: Date) => {
  const res = await InfosModel.aggregate<{ _id: number; count: number }>([
    ...basicMatch(user._id, start, end),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        durationMs: 1,
        id: 1,
      },
    },
    {
      $group: {
        _id: "$hour",
        count: { $sum: getTrackSumType(user, "$durationMs") },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  return res;
};
