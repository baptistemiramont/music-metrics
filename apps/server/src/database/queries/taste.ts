import { PipelineStage } from "mongoose";
import { Timesplit } from "../../tools/types";
import { InfosModel } from "../Models";
import { Listened } from "../schemas/recap";
import { User } from "../schemas/user";
import { firstDayOfWeek, statsTimezone } from "./days";
import { listensPerMainArtist } from "./genres";
import { measuredField, rankedByOf } from "./ranking";
import { withReleaseYear } from "./releases";
import { albumsShown, artistsShown, songsShown } from "./shown";
import {
  basicMatch,
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  getTrackSortType,
  ranked,
  sortByTimeSplit,
  unrankedArtists,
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

// The steps of the artist shares: few enough columns to read, with enough
// listens in each
export type SharesStep = "day" | "week" | "month" | "year";

const DAY_MS = 86_400_000;
// The days a period runs at most for each step, years past the last
const SHARES_STEPS: [SharesStep, number][] = [
  ["day", 14],
  ["week", 92],
  ["month", 800],
];
// Up to this many days, a period has no artist shares
const NO_SHARES_DAYS = 2;
// The artists of each step whose share is told
const TOP_ARTISTS = 5;

// The step of the artist shares of a period, null when it is too short
const sharesStepOf = (start: Date, end: Date): SharesStep | null => {
  const days = (end.getTime() - start.getTime()) / DAY_MS;
  if (days <= NO_SHARES_DAYS) {
    return null;
  }
  return SHARES_STEPS.find(([, most]) => days <= most)?.[0] ?? "year";
};

interface SharesOfStep extends Listened {
  // The first day of the step, "YYYY-MM-DD" in the time zone of the
  // statistics
  start: string;
  artists: (Listened & { id: string })[];
}

// The listens of each step of the period with a listen and its main artists
// the most listened to, as the account measures them: each listen counts for
// its main artist only, so the shares of a step add up to its listens. An
// unidentified local file counts in its step but in no top, the listens of a
// blacklisted artist in no step.
export const getArtistShares = async (user: User, start: Date, end: Date) => {
  const step = sharesStepOf(start, end);
  if (step === null) {
    return { step, steps: [] };
  }
  const timezone = statsTimezone(user);
  const field = measuredField(rankedByOf(user));
  const steps = await InfosModel.aggregate<SharesOfStep>([
    ...basicMatch(user._id, start, end),
    {
      $group: {
        _id: {
          start: {
            $dateToString: {
              format: "%Y-%m-%d",
              timezone,
              date: {
                $dateTrunc: {
                  date: "$played_at",
                  unit: step,
                  timezone,
                  startOfWeek: firstDayOfWeek(user),
                },
              },
            },
          },
          artist: "$primaryArtistId",
        },
        listens: { $sum: 1 },
        durationMs: { $sum: "$durationMs" },
      },
    },
    // By id when they tie, or their order would change from a call to another
    { $sort: { [field]: -1, "_id.artist": 1 } },
    {
      $group: {
        _id: "$_id.start",
        listens: { $sum: "$listens" },
        durationMs: { $sum: "$durationMs" },
        artists: {
          $push: {
            id: "$_id.artist",
            listens: "$listens",
            durationMs: "$durationMs",
          },
        },
      },
    },
    {
      $set: {
        artists: {
          $slice: [
            {
              $filter: {
                input: "$artists",
                cond: { $not: { $in: ["$$this.id", unrankedArtists(user)] } },
              },
            },
            TOP_ARTISTS,
          ],
        },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        start: "$_id",
        listens: 1,
        durationMs: 1,
        artists: 1,
      },
    },
  ]);
  const shown = await artistsShown(
    steps.flatMap(({ artists }) => artists.map(({ id }) => id)),
  );
  return {
    step,
    steps: steps.map(({ artists, ...rest }) => ({
      ...rest,
      artists: artists.flatMap((item) => {
        const artist = shown.get(item.id);
        return artist ? [{ ...item, artist }] : [];
      }),
    })),
  };
};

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
