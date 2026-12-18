import { PipelineStage } from "mongoose";

import { getWithDefault } from "../../tools/env";
import { NotFoundError } from "../../tools/errors/error";
import {
  openRecapYears,
  recapBounds,
  recapYearOf,
} from "../../tools/recapYear";
import { InfosModel, RecapModel } from "../Models";
import {
  Listened,
  RankedBy,
  Recap,
  RecapDiscovery,
  RecapTopItem,
  RecapTotals,
  StoredRecap,
} from "../schemas/recap";
import { User } from "../schemas/user";
import { getBest, ItemType } from "./stats";
import {
  basicMatch,
  getGroupByDateProjection,
  getTrackSortType,
  identifiedMatch,
  lightAlbumLookupPipeline,
  lightArtistLookupPipeline,
  lightTrackLookupPipeline,
  ranked,
  rankedCreditedArtists,
} from "./statsTools";

// The items of each top of a recap, and its discoveries of each kind.
const TOP_SIZE = 5;
const DISCOVERIES = 5;
// A new song or artist is a discovery when still played this long after its
// first listen.
const KEPT_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

class RecapNotOpenError extends NotFoundError {
  code = "RECAP_NOT_OPEN";
}

const statsTimezone = (user: User) =>
  user.settings.timezone ?? getWithDefault("TIMEZONE", "Europe/Paris");

interface Period {
  start: Date;
  end: Date;
}

// basicMatch leaves out the listens played on the start of its period: the
// period counted starts a millisecond earlier, for a listen at midnight on
// 1 December to count in the recap year it starts.
const countedPeriod = ({ start, end }: Period): Period => ({
  start: new Date(start.getTime() - 1),
  end,
});

// What the tops and the moments of a recap rank by, as the tops of the app do.
const rankedByOf = (user: User): RankedBy =>
  user.settings.metricUsed === "number" ? "number" : "duration";

const measured = (rankedBy: RankedBy, { listens, durationMs }: Listened) =>
  rankedBy === "number" ? listens : durationMs;

// The recaps the account can read now, the latest first.
export const openRecapYearsOf = (user: User, now: Date) =>
  openRecapYears(user.firstListenedAt, now, statsTimezone(user));

// The recap year under way, whose recap opens at its end.
export const recapYearUnderWay = (user: User, now: Date) =>
  recapYearOf(now, statsTimezone(user));

function assertOpen(user: User, year: number, now: Date) {
  if (!openRecapYearsOf(user, now).includes(year)) {
    throw new RecapNotOpenError();
  }
}

const asFacet = (stages: readonly PipelineStage[]) =>
  stages as PipelineStage.FacetPipelineStage[];

// The listens of the period, their time, and the songs and the artists they
// count for, as the home page counts them.
async function totalsOf(user: User, { start, end }: Period) {
  const [result] = await InfosModel.aggregate([
    ...basicMatch(user._id, start, end),
    {
      $facet: {
        listens: [
          {
            $group: {
              _id: null,
              listens: { $sum: 1 },
              durationMs: { $sum: "$durationMs" },
            },
          },
        ],
        songs: [{ $group: { _id: "$id" } }, { $count: "count" }],
        artists: [
          ...asFacet(rankedCreditedArtists(user)),
          { $group: { _id: "$artistIds" } },
          { $count: "count" },
        ],
      },
    },
  ]);
  return {
    listens: result.listens[0]?.listens ?? 0,
    durationMs: result.listens[0]?.durationMs ?? 0,
    songs: result.songs[0]?.count ?? 0,
    artists: result.artists[0]?.count ?? 0,
  } satisfies RecapTotals;
}

interface Slice<Id> extends Listened {
  _id: Id;
}

interface DayId {
  year: number;
  month: number;
  day: number;
}

// The listens of each day and of each hour of the period, in the time zone of
// the statistics.
async function daysAndHoursOf(user: User, { start, end }: Period) {
  const slice = (id: unknown) => ({
    $group: {
      _id: id,
      listens: { $sum: 1 },
      durationMs: { $sum: "$durationMs" },
    },
  });
  const [result] = await InfosModel.aggregate<{
    days: Slice<DayId>[];
    hours: Slice<number>[];
  }>([
    ...basicMatch(user._id, start, end),
    {
      $project: {
        ...getGroupByDateProjection(statsTimezone(user)),
        durationMs: 1,
      },
    },
    {
      $facet: {
        days: [
          slice({ year: "$year", month: "$month", day: "$day" }),
          { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
        ],
        hours: [slice("$hour"), { $sort: { _id: 1 } }],
      },
    },
  ]);
  return result ?? { days: [], hours: [] };
}

const twoDigits = (value: number) => String(value).padStart(2, "0");
const dayString = ({ year, month, day }: DayId) =>
  `${year}-${twoDigits(month)}-${twoDigits(day)}`;
const dayNumber = ({ year, month, day }: DayId) =>
  Date.UTC(year, month - 1, day) / DAY_MS;

// The 12 months of the recap year, from December, those without a listen too.
function monthsOf(year: number, days: Slice<DayId>[]): Recap["months"] {
  const months = Array.from({ length: 12 }, (_, index) => ({
    year: index === 0 ? year - 1 : year,
    month: index === 0 ? 12 : index,
    listens: 0,
    durationMs: 0,
  }));
  for (const { _id, listens, durationMs } of days) {
    const month = months.find(
      (m) => m.year === _id.year && m.month === _id.month,
    );
    if (month) {
      month.listens += listens;
      month.durationMs += durationMs;
    }
  }
  return months;
}

// The slice listened the most, the earliest of those tied.
function most<Id>(slices: Slice<Id>[], rankedBy: RankedBy) {
  return slices.reduce<Slice<Id> | null>(
    (best, slice) =>
      !best || measured(rankedBy, slice) > measured(rankedBy, best)
        ? slice
        : best,
    null,
  );
}

function busiestDayOf(
  days: Slice<DayId>[],
  rankedBy: RankedBy,
): Recap["busiestDay"] {
  const day = most(days, rankedBy);
  return (
    day && {
      date: dayString(day._id),
      listens: day.listens,
      durationMs: day.durationMs,
    }
  );
}

// The most days in a row with a listen, the earliest of those tied. The days
// come sorted.
function longestStreakOf(days: Slice<DayId>[]): Recap["longestStreak"] {
  let best: Recap["longestStreak"] = null;
  let streak: { days: number; start: DayId; last: DayId } | null = null;
  for (const { _id } of days) {
    streak =
      streak && dayNumber(_id) - dayNumber(streak.last) === 1
        ? { days: streak.days + 1, start: streak.start, last: _id }
        : { days: 1, start: _id, last: _id };
    if (!best || streak.days > best.days) {
      best = {
        days: streak.days,
        start: dayString(streak.start),
        end: dayString(_id),
      };
    }
  }
  return best;
}

// The hour listened the most, and its share of the recap year.
function goldenHourOf(
  hours: Slice<number>[],
  totals: Listened,
  rankedBy: RankedBy,
): Recap["goldenHour"] {
  const hour = most(hours, rankedBy);
  const total = measured(rankedBy, totals);
  return (
    hour && {
      hour: hour._id,
      listens: hour.listens,
      durationMs: hour.durationMs,
      share: total > 0 ? measured(rankedBy, hour) / total : 0,
    }
  );
}

// The rank of each of these items among all the items of the period, as a
// top ranks them.
async function ranksAmong(
  itemType: ItemType,
  user: User,
  { start, end }: Period,
  ids: string[],
) {
  const rows = await InfosModel.aggregate<{ _id: string; rank: number }>([
    ...basicMatch(user._id, start, end),
    ...itemType.rows,
    {
      $group: {
        _id: itemType.field,
        duration_ms: { $sum: "$durationMs" },
        count: { $sum: 1 },
      },
    },
    { $match: { _id: { $nin: itemType.unranked(user) } } },
    ...ranked(getTrackSortType(user)),
    { $match: { _id: { $in: ids } } },
    { $project: { rank: 1 } },
  ]);
  return new Map(rows.map(({ _id, rank }) => [_id, rank]));
}

// The documents a top item of each kind is shown with.
const topKinds = {
  songs: {
    itemType: ItemType.track,
    shown: ({ track, album, artist }: any) => ({ track, album, artist }),
  },
  artists: {
    itemType: ItemType.artist,
    shown: ({ artist }: any) => ({ artist }),
  },
  albums: {
    itemType: ItemType.album,
    shown: ({ album, artist }: any) => ({ album, artist }),
  },
};

interface Ranked {
  _id: string;
  rank: number;
  count: number;
  duration_ms: number;
}

// An item of a top of the recap, with its rank in the recap year before.
const topItem = (
  { _id, rank, count, duration_ms }: Ranked,
  previousRanks: Map<string, number>,
): RecapTopItem => ({
  id: _id,
  rank,
  previousRank: previousRanks.get(_id) ?? null,
  count,
  duration_ms,
});

async function topOf(
  { itemType, shown }: (typeof topKinds)[keyof typeof topKinds],
  user: User,
  period: Period,
  previous: Period,
): Promise<RecapTopItem[]> {
  const items = await getBest(
    itemType,
    user,
    period.start,
    period.end,
    TOP_SIZE,
    0,
  );
  const previousRanks = await ranksAmong(
    itemType,
    user,
    previous,
    items.map(({ _id }) => _id),
  );
  return items.map((item) => ({
    ...topItem(item, previousRanks),
    ...shown(item),
  }));
}

// The genres of the main artist of each listen of the period, all of them
// ranked as the tops rank, and the listens whose main artist has a genre.
async function genresOfListens(user: User, { start, end }: Period) {
  const [result] = await InfosModel.aggregate<{
    known: { listens: number }[];
    ranked: Ranked[];
  }>([
    ...basicMatch(user._id, start, end),
    {
      $group: {
        _id: "$primaryArtistId",
        count: { $sum: 1 },
        duration_ms: { $sum: "$durationMs" },
      },
    },
    {
      $lookup: {
        from: "artists",
        localField: "_id",
        foreignField: "id",
        pipeline: [{ $project: { _id: 0, genres: 1 } }],
        as: "artist",
      },
    },
    { $set: { genres: { $ifNull: [{ $first: "$artist.genres" }, []] } } },
    { $match: { "genres.0": { $exists: true } } },
    {
      $facet: {
        known: [{ $group: { _id: null, listens: { $sum: "$count" } } }],
        ranked: [
          { $unwind: "$genres" },
          {
            $group: {
              _id: "$genres",
              count: { $sum: "$count" },
              duration_ms: { $sum: "$duration_ms" },
            },
          },
          ...ranked(getTrackSortType(user)),
          { $sort: { rank: 1 } },
        ],
      },
    },
  ]);
  return {
    knownListens: result?.known[0]?.listens ?? 0,
    ranked: result?.ranked ?? [],
  };
}

// The best genres of the period, each with its rank in the period before.
async function topGenresOf(user: User, period: Period, previous: Period) {
  const [genres, previousGenres] = await Promise.all([
    genresOfListens(user, period),
    genresOfListens(user, previous),
  ]);
  const previousRanks = new Map(
    previousGenres.ranked.map(({ _id, rank }) => [_id, rank]),
  );
  return {
    knownListens: genres.knownListens,
    top: genres.ranked
      .slice(0, TOP_SIZE)
      .map((genre) => topItem(genre, previousRanks)),
  };
}

// What the songs and the artists are counted by, and shown with.
const discoveryKinds = {
  songs: {
    field: "$id",
    rows: (): PipelineStage[] => [identifiedMatch("id")],
    details: [
      { $lookup: lightTrackLookupPipeline("_id") },
      { $unwind: "$track" },
      { $lookup: lightAlbumLookupPipeline("track.album") },
      { $unwind: "$album" },
      { $lookup: lightArtistLookupPipeline("track.artists") },
      { $unwind: "$artist" },
    ] satisfies PipelineStage.FacetPipelineStage[],
  },
  artists: {
    field: "$artistIds",
    rows: rankedCreditedArtists,
    details: [
      { $lookup: lightArtistLookupPipeline("_id", false) },
      { $unwind: "$artist" },
    ] satisfies PipelineStage.FacetPipelineStage[],
  },
};

// The songs or the artists first heard in the period, and the ones of them
// still played 30 days after their first listen, the most listened first.
async function discoveriesOf(
  {
    field,
    rows,
    details,
  }: (typeof discoveryKinds)[keyof typeof discoveryKinds],
  user: User,
  { start, end }: Period,
) {
  const [result] = await InfosModel.aggregate<{
    count: { count: number }[];
    kept: RecapDiscovery[];
  }>([
    {
      $match: {
        owner: user._id,
        blacklistedBy: { $exists: 0 },
        played_at: { $lt: end },
      },
    },
    ...rows(user),
    {
      $group: {
        _id: field,
        firstListenedAt: { $min: "$played_at" },
        lastListenedAt: { $max: "$played_at" },
        listens: { $sum: 1 },
      },
    },
    { $match: { firstListenedAt: { $gt: start } } },
    {
      $facet: {
        count: [{ $count: "count" }],
        kept: [
          {
            $match: {
              $expr: {
                $gte: [
                  "$lastListenedAt",
                  { $add: ["$firstListenedAt", KEPT_AFTER_MS] },
                ],
              },
            },
          },
          { $sort: { listens: -1, _id: 1 } },
          { $limit: DISCOVERIES },
          ...details,
          {
            $set: {
              id: "$_id",
              firstListenedOn: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$firstListenedAt",
                  timezone: statsTimezone(user),
                },
              },
            },
          },
          { $unset: ["_id", "firstListenedAt", "lastListenedAt"] },
        ],
      },
    },
  ]);
  return { count: result?.count[0]?.count ?? 0, kept: result?.kept ?? [] };
}

async function computeRecap(user: User, year: number): Promise<Recap> {
  const timezone = statsTimezone(user);
  const bounds = recapBounds(year, timezone);
  const period = countedPeriod(bounds);
  const previousPeriod = countedPeriod(recapBounds(year - 1, timezone));
  const rankedBy = rankedByOf(user);
  const [
    totals,
    previous,
    { days, hours },
    songs,
    artists,
    albums,
    songDiscoveries,
    artistDiscoveries,
    genres,
  ] = await Promise.all([
    totalsOf(user, period),
    totalsOf(user, previousPeriod),
    daysAndHoursOf(user, period),
    topOf(topKinds.songs, user, period, previousPeriod),
    topOf(topKinds.artists, user, period, previousPeriod),
    topOf(topKinds.albums, user, period, previousPeriod),
    discoveriesOf(discoveryKinds.songs, user, period),
    discoveriesOf(discoveryKinds.artists, user, period),
    topGenresOf(user, period, previousPeriod),
  ]);
  return {
    ...bounds,
    rankedBy,
    totals: {
      ...totals,
      newSongs: songDiscoveries.count,
      newArtists: artistDiscoveries.count,
    },
    previous: previous.listens > 0 ? previous : null,
    tops: { songs, artists, albums, genres: genres.top },
    knownGenreShare:
      totals.listens > 0 ? genres.knownListens / totals.listens : 0,
    months: monthsOf(year, days),
    busiestDay: busiestDayOf(days, rankedBy),
    longestStreak: longestStreakOf(days),
    goldenHour: goldenHourOf(hours, totals, rankedBy),
    discoveries: {
      songs: songDiscoveries.kept,
      artists: artistDiscoveries.kept,
    },
  };
}

const shownRecap = ({ year, generatedAt, recap }: StoredRecap) => ({
  year,
  generatedAt,
  recap,
});

// Counts the recap again, in place of the one stored.
export async function generateRecap(user: User, year: number, now: Date) {
  assertOpen(user, year, now);
  const recap = await computeRecap(user, year);
  const stored = await RecapModel.findOneAndUpdate(
    { owner: user._id, year },
    { generatedAt: new Date(), recap },
    { upsert: true, returnDocument: "after" },
  ).lean<StoredRecap>();
  return shownRecap(stored);
}

// The recap as it was generated, generated the first time it is read.
export async function getRecap(user: User, year: number, now: Date) {
  assertOpen(user, year, now);
  const stored = await RecapModel.findOne({
    owner: user._id,
    year,
  }).lean<StoredRecap>();
  return stored ? shownRecap(stored) : generateRecap(user, year, now);
}

export const deleteRecapsOf = (userId: string) =>
  RecapModel.deleteMany({ owner: userId });
