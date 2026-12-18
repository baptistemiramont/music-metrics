import { Timesplit } from "../../tools/types";
import { InfosModel } from "../Models";
import { User } from "../schemas/user";
import { listensPerMainArtist } from "./genres";
import {
  basicMatch,
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  getTrackSortType,
  ranked,
  sortByTimeSplit,
} from "./statsTools";

// The artists named beside each genre.
const ARTISTS_PER_GENRE = 3;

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

// The listens counted, and their time, as the tops count them.
interface Counts {
  count: number;
  duration_ms: number;
}

export interface Genres {
  listened: Counts;
  known: Counts;
  genres: (Counts & {
    genre: string;
    rank: number;
    artists: (Counts & {
      artist: { id: string; name: string; images: unknown[] };
    })[];
  })[];
}

// The counts of all the rows, added up.
const summed = [
  {
    $group: {
      _id: null,
      count: { $sum: "$count" },
      duration_ms: { $sum: "$duration_ms" },
    },
  },
  { $unset: "_id" },
];

// The best genres of the period, each listen counted for the genres of its
// main artist, ranked as the tops rank, with their artists the most listened
// to, all of them without a number. Beside them, the listens of the period,
// and the ones whose main artist has a genre.
export async function getGenres(
  user: User,
  start: Date,
  end: Date,
  nb?: number,
) {
  const measure = getTrackSortType(user);
  const [result] = await InfosModel.aggregate<{
    listened: Counts[];
    known: Counts[];
    genres: Genres["genres"];
  }>([
    ...listensPerMainArtist(user, start, end),
    {
      $facet: {
        listened: summed,
        known: [
          { $match: { "artist.genres.0": { $exists: true } } },
          ...summed,
        ],
        genres: [
          { $unwind: "$artist.genres" },
          {
            $group: {
              _id: "$artist.genres",
              count: { $sum: "$count" },
              duration_ms: { $sum: "$duration_ms" },
              artists: {
                $topN: {
                  n: ARTISTS_PER_GENRE,
                  sortBy: { [measure]: -1, _id: 1 },
                  output: {
                    artist: {
                      id: "$_id",
                      name: "$artist.name",
                      images: "$artist.images",
                    },
                    count: "$count",
                    duration_ms: "$duration_ms",
                  },
                },
              },
            },
          },
          ...ranked(measure),
          { $sort: { rank: 1 } },
          ...(nb ? [{ $limit: nb }] : []),
          { $set: { genre: "$_id" } },
          { $unset: "_id" },
        ],
      },
    },
  ]);
  const nothing = { count: 0, duration_ms: 0 };
  return {
    listened: result?.listened[0] ?? nothing,
    known: result?.known[0] ?? nothing,
    genres: result?.genres ?? [],
  } satisfies Genres;
}
