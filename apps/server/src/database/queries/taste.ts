import { PipelineStage } from "mongoose";
import { Timesplit } from "../../tools/types";
import { InfosModel } from "../Models";
import { Listened } from "../schemas/recap";
import { User } from "../schemas/user";
import { listensPerMainArtist } from "./genres";
import { measuredField, rankedByOf } from "./ranking";
import { withReleaseYear } from "./releases";
import { albumsShown, songsShown } from "./shown";
import {
  basicMatch,
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  getTrackSortType,
  ranked,
  sortByTimeSplit,
  yearOf,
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

interface ListedOfYear extends Listened {
  _id: string;
}

// What a release year opened lists: the songs that first came out that year,
// or the albums released that year, by their own release date. Each listen
// goes to the item of its field, kept when it is of the year and shown with
// its details, one without them left out.
const YEAR_LISTS = {
  songs: {
    field: "$id",
    ofYear: (year: number): PipelineStage[] => [
      ...withReleaseYear,
      { $match: { releaseYear: year } },
    ],
    shown: songsShown,
  },
  albums: {
    field: "$albumId",
    ofYear: (year: number): PipelineStage[] => [
      {
        $lookup: {
          from: "albums",
          localField: "_id",
          foreignField: "id",
          pipeline: [{ $project: { _id: 0, year: yearOf("$release_date") } }],
          as: "album",
        },
      },
      { $match: { "album.year": year } },
    ],
    shown: albumsShown,
  },
};

export type ReleaseYearList = keyof typeof YEAR_LISTS;
// As the route names them
export const RELEASE_YEAR_LISTS = Object.keys(YEAR_LISTS) as ReleaseYearList[];

// The songs that first came out in a year, or the albums released in it, of
// the listens of the period, ranked as the tops rank them, the limit first or
// all of them, and how many there are
export const getReleaseYearList = async (
  user: User,
  start: Date,
  end: Date,
  year: number,
  listed: ReleaseYearList,
  limit?: number,
) => {
  const { field, ofYear, shown } = YEAR_LISTS[listed];
  const [result] = await InfosModel.aggregate<{
    counted: { count: number }[];
    items: ListedOfYear[];
  }>([
    ...basicMatch(user._id, start, end),
    {
      $group: {
        _id: field,
        listens: { $sum: 1 },
        durationMs: { $sum: "$durationMs" },
      },
    },
    ...ofYear(year),
    // By id when they tie, or their order would change from a call to another
    { $sort: { [measuredField(rankedByOf(user))]: -1, _id: 1 } },
    {
      $facet: {
        counted: [{ $count: "count" }],
        items: [
          ...(limit === undefined ? [] : [{ $limit: limit }]),
          { $project: { _id: 1, listens: 1, durationMs: 1 } },
        ],
      },
    },
  ]);
  const items = result?.items ?? [];
  const details = await shown(items.map(({ _id }) => _id));
  return {
    count: result?.counted[0]?.count ?? 0,
    items: items.flatMap(({ _id, listens, durationMs }) => {
      const item = details.get(_id);
      return item ? [{ id: _id, listens, durationMs, ...item }] : [];
    }),
  };
};
