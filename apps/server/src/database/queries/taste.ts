import { Timesplit } from "../../tools/types";
import { InfosModel } from "../Models";
import { User } from "../schemas/user";
import { listensPerMainArtist } from "./genres";
import { withReleaseYear } from "./releases";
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
    ...withReleaseYear,
    { $match: { releaseYear: { $ne: null } } },
    { $unwind: "$steps" },
    {
      $group: {
        _id: { step: "$steps.step", year: "$releaseYear" },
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
  // How many genres the period has, all of them listed or not
  count: number;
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
// to, all of them without a number, and how many there are. Beside them, the
// listens of the period, and the ones whose main artist has a genre.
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
    counted: { count: number }[];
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
        counted: [
          { $unwind: "$artist.genres" },
          { $group: { _id: "$artist.genres" } },
          { $count: "count" },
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
    count: result?.counted[0]?.count ?? 0,
    genres: result?.genres ?? [],
  } satisfies Genres;
}
