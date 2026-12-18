import { Timesplit } from "../../tools/types";
import { InfosModel } from "../Models";
import { User } from "../schemas/user";
import {
  basicMatch,
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  sortByTimeSplit,
} from "./statsTools";

// Spotify dates some albums 0000, and no song it plays came out before.
const FIRST_RELEASE_YEAR = 1900;

// The year of a release date, "1975", "1975-06" or "1975-06-01", or null when
// it is empty or not a year.
const yearOf = (releaseDate: string) => ({
  $let: {
    vars: {
      year: {
        $convert: {
          input: { $first: { $split: [releaseDate, "-"] } },
          to: "int",
          onError: null,
          onNull: null,
        },
      },
    },
    in: { $cond: [{ $gte: ["$$year", FIRST_RELEASE_YEAR] }, "$$year", null] },
  },
});

export interface ReleaseYears {
  _id: Record<string, number> | null;
  years: { year: number; count: number; duration_ms: number }[];
}

// The listens of each step of the period, counted for the release year of
// their song: the earliest among the albums of its versions, the one listened
// to and the ones merged into it. The songs without a known release year are
// left out, and so are the steps without any song left.
export const getReleaseYearsPer = (
  user: User,
  start: Date,
  end: Date,
  timeSplit = Timesplit.day,
) =>
  InfosModel.aggregate<ReleaseYears>([
    ...basicMatch(user._id, start, end),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        id: 1,
        durationMs: 1,
      },
    },
    {
      $group: {
        _id: { step: getGroupingByTimeSplit(timeSplit), song: "$id" },
        count: { $sum: 1 },
        duration_ms: { $sum: "$durationMs" },
      },
    },
    // Each song is looked up once, whatever the number of its steps.
    {
      $group: {
        _id: "$_id.song",
        steps: {
          $push: {
            step: "$_id.step",
            count: "$count",
            duration_ms: "$duration_ms",
          },
        },
      },
    },
    {
      $lookup: {
        from: "tracks",
        localField: "_id",
        foreignField: "id",
        pipeline: [{ $project: { _id: 0, album: 1 } }],
        as: "version",
      },
    },
    {
      $lookup: {
        from: "tracks",
        localField: "_id",
        foreignField: "mergedInto",
        pipeline: [{ $project: { _id: 0, album: 1 } }],
        as: "merged",
      },
    },
    {
      $set: {
        albumIds: { $concatArrays: ["$version.album", "$merged.album"] },
      },
    },
    {
      $lookup: {
        from: "albums",
        localField: "albumIds",
        foreignField: "id",
        pipeline: [{ $project: { _id: 0, year: yearOf("$release_date") } }],
        as: "albums",
      },
    },
    { $set: { year: { $min: "$albums.year" } } },
    { $match: { year: { $ne: null } } },
    { $unwind: "$steps" },
    {
      $group: {
        _id: { step: "$steps.step", year: "$year" },
        count: { $sum: "$steps.count" },
        duration_ms: { $sum: "$steps.duration_ms" },
      },
    },
    {
      $group: {
        _id: "$_id.step",
        years: {
          $push: {
            year: "$_id.year",
            count: "$count",
            duration_ms: "$duration_ms",
          },
        },
      },
    },
    {
      $set: { years: { $sortArray: { input: "$years", sortBy: { year: 1 } } } },
    },
    ...sortByTimeSplit(timeSplit, "_id"),
  ]);
