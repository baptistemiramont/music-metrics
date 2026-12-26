import {
  CurrentStreak,
  DateId,
  Listened,
  PartOfDay,
  Timesplit,
} from "@music-metrics/contract";
import { PipelineStage } from "mongoose";

import {
  CountedHook,
  findHooks,
  HOOK_PLAYS,
  hooksCountedIn,
} from "../../tools/hooks";
import { findDives, listeningOf, MIN_DIVE_PLAYS } from "../../tools/deepDives";
import { PARTS_OF_DAY } from "../../tools/partsOfDay";
import {
  CountedStretch,
  countedIn,
  dayNumber,
  PlaysOnDay,
} from "../../tools/stretches";
import { comparedWeek, WeekHour } from "../../tools/usualWeek";
import { InfosModel } from "../Models";
import { User } from "../schemas/user";
import {
  currentStreakOf,
  dayIn,
  firstDayIn,
  dayOfListen,
  lastDayIn,
  longestStreakOf,
  statsTimezone,
  weekStartsOn,
} from "./days";
import { ItemType } from "./itemType";
import { measuredField, most, rankedByOf } from "./ranking";
import { artistsShown, songsShown } from "./shown";
import {
  basicMatch,
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  identifiedMatch,
  rankedCreditedArtists,
  sortByTimeSplit,
} from "./statsTools";
import { Plays, playsPerDay, toDays } from "./timeline";

interface Day extends Listened {
  day: string;
}

// The days of the period in the time zone of the statistics, "YYYY-MM-DD"
// both included: from the first listen of the account, or its start, to
// today, or its last day
const daysOfPeriod = (user: User, start: Date, end: Date, now: Date) => {
  const timezone = statsTimezone(user);
  const today = dayIn(timezone, now);
  const from = dayIn(
    timezone,
    new Date(Math.max(start.getTime(), user.firstListenedAt?.getTime() ?? 0)),
  );
  const lastOfPeriod = lastDayIn(timezone, end);
  return {
    timezone,
    today,
    from,
    to: lastOfPeriod < today ? lastOfPeriod : today,
  };
};

// The days in a row with a listen up to today, in the time zone of the
// statistics, or up to yesterday while today has none yet
export const getCurrentStreak = async (
  user: User,
  now: Date,
): Promise<CurrentStreak> => {
  const timezone = statsTimezone(user);
  const today = dayIn(timezone, now);
  const listenedDays = await InfosModel.aggregate<{ _id: string }>([
    ...basicMatch(user._id, new Date(0), now),
    { $group: { _id: dayOfListen(timezone) } },
    { $sort: { _id: -1 } },
  ]);
  const latestFirst = listenedDays.map(({ _id }) => _id);
  return {
    days: currentStreakOf(latestFirst, today),
    listenedToday: latestFirst[0] === today,
  };
};

// The listens of each day of the period, in the time zone of the statistics,
// and what they tell: the busiest day, the longest streak in the period and
// the current streak over the whole history. The days of the period run from
// the first listen of the account, or its start, to today, or its end, both
// included, "YYYY-MM-DD" in that time zone.
export const getListeningDays = async (
  user: User,
  start: Date,
  end: Date,
  now: Date,
) => {
  const { timezone, today, from, to } = daysOfPeriod(user, start, end, now);
  const [days, currentStreak] = await Promise.all([
    InfosModel.aggregate<Day>([
      ...basicMatch(user._id, start, end),
      {
        $group: {
          _id: dayOfListen(timezone),
          listens: { $sum: 1 },
          durationMs: { $sum: "$durationMs" },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, day: "$_id", listens: 1, durationMs: 1 } },
    ]),
    getCurrentStreak(user, now),
  ]);

  return {
    timezone,
    today,
    from,
    to,
    days,
    busiestDay: most(days, rankedByOf(user)),
    longestStreak: longestStreakOf(days.map(({ day }) => day)),
    currentStreak: currentStreak.days,
    periodDays: Math.max(0, dayNumber(to) - dayNumber(from) + 1),
  };
};

// The items each part of the day shows first
const SHOWN_PER_PART = 5;

// The part of the day of a listen, in an aggregation
const partOfListen = (timezone: string) => ({
  $let: {
    vars: { hour: { $hour: { date: "$played_at", timezone } } },
    in: {
      $switch: {
        branches: PARTS_OF_DAY.filter(({ from, to }) => from < to).map(
          ({ part, from, to }) => ({
            case: {
              $and: [{ $gte: ["$$hour", from] }, { $lt: ["$$hour", to] }],
            },
            then: part,
          }),
        ),
        default: "night",
      },
    },
  },
});

interface Counted extends Listened {
  id: string;
}

// The items of a part of the day, all of them counted
interface PartList {
  count: number;
  items: Counted[];
}

const NO_LIST: PartList = { count: 0, items: [] };

// Lists as the lists show them, each item with its details from shownOf, an
// item without any left out
const shownLists = async <D, T>(
  lists: PartList[],
  shownOf: (ids: string[]) => Promise<Map<string, D>>,
  withDetails: (item: Counted, details: D) => T,
) => {
  const shown = await shownOf(
    lists.flatMap(({ items }) => items.map(({ id }) => id)),
  );
  return lists.map(({ count, items }) => ({
    count,
    items: items.flatMap((item) => {
      const details = shown.get(item.id);
      return details ? [withDetails(item, details)] : [];
    }),
  }));
};

// What a part of the day lists, as its route names it: how the tops rank it
// and how the lists show it
export const PART_LISTS = {
  songs: {
    itemType: ItemType.track,
    shown: (lists: PartList[]) =>
      shownLists(lists, songsShown, (item, song) => ({ ...item, ...song })),
  },
  artists: {
    itemType: ItemType.artist,
    shown: (lists: PartList[]) =>
      shownLists(lists, artistsShown, (item, artist) => ({ ...item, artist })),
  },
};

// The items of each part of the day, ranked as the tops rank them, the limit
// first or all of them, and how many there are
const bestPerPart = (
  itemType: ItemType,
  user: User,
  limit?: number,
): PipelineStage.FacetPipelineStage[] => [
  ...(itemType.rows as PipelineStage.FacetPipelineStage[]),
  { $match: { [itemType.field.slice(1)]: { $nin: itemType.unranked(user) } } },
  {
    $group: {
      _id: { part: "$part", id: itemType.field },
      listens: { $sum: 1 },
      durationMs: { $sum: "$durationMs" },
    },
  },
  // By id when they tie, or their order would change from a call to another
  { $sort: { [measuredField(rankedByOf(user))]: -1, "_id.id": 1 } },
  {
    $group: {
      _id: "$_id.part",
      count: { $sum: 1 },
      items: {
        $push: {
          id: "$_id.id",
          listens: "$listens",
          durationMs: "$durationMs",
        },
      },
    },
  },
  ...(limit === undefined
    ? []
    : [{ $set: { items: { $slice: ["$items", limit] } } }]),
];

type PerPart<T> = { _id: PartOfDay } & T;

// The songs and the artists of each part of the day the most listened to in
// the period, SHOWN_PER_PART of each and how many there are, and all the
// listens of each part
export const getPartsOfDay = async (user: User, start: Date, end: Date) => {
  const [result] = await InfosModel.aggregate<{
    totals: PerPart<Listened>[];
    songs: PerPart<PartList>[];
    artists: PerPart<PartList>[];
  }>([
    ...basicMatch(user._id, start, end),
    { $set: { part: partOfListen(statsTimezone(user)) } },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: "$part",
              listens: { $sum: 1 },
              durationMs: { $sum: "$durationMs" },
            },
          },
        ],
        songs: bestPerPart(PART_LISTS.songs.itemType, user, SHOWN_PER_PART),
        artists: bestPerPart(PART_LISTS.artists.itemType, user, SHOWN_PER_PART),
      },
    },
  ]);
  const inPart = <T>(rows: PerPart<T>[] | undefined, part: PartOfDay) =>
    rows?.find(({ _id }) => _id === part);
  const [songs, artists] = await Promise.all([
    PART_LISTS.songs.shown(
      PARTS_OF_DAY.map(({ part }) => inPart(result?.songs, part) ?? NO_LIST),
    ),
    PART_LISTS.artists.shown(
      PARTS_OF_DAY.map(({ part }) => inPart(result?.artists, part) ?? NO_LIST),
    ),
  ]);

  return PARTS_OF_DAY.map(({ part, from, to }, i) => {
    const total = inPart(result?.totals, part);
    return {
      part,
      from,
      to,
      listens: total?.listens ?? 0,
      durationMs: total?.durationMs ?? 0,
      songs: songs[i]!,
      artists: artists[i]!,
    };
  });
};

// The songs or the artists of a part of the day of the period, ranked as the
// tops rank them, the limit first or all of them, and how many there are
export const getPartOfDay = async (
  user: User,
  start: Date,
  end: Date,
  part: PartOfDay,
  listed: keyof typeof PART_LISTS,
  limit?: number,
) => {
  const [list = NO_LIST] = await InfosModel.aggregate<PartList>([
    ...basicMatch(user._id, start, end),
    { $set: { part: partOfListen(statsTimezone(user)) } },
    { $match: { part } },
    ...(bestPerPart(
      PART_LISTS[listed].itemType,
      user,
      limit,
    ) as PipelineStage[]),
  ]);
  const [shown] = await PART_LISTS[listed].shown([list]);
  return shown!;
};

// The hour of the week of a listen in an aggregation, its weekday from 1 on
// Monday to 7 on Sunday
const hourOfWeek = (timezone: string) => ({
  weekday: { $isoDayOfWeek: { date: "$played_at", timezone } },
  hour: { $hour: { date: "$played_at", timezone } },
});

interface ListenedHour extends Listened {
  _id: { weekday: number; hour: number };
}

const weekHoursOf = (rows: ListenedHour[]) =>
  rows.map(({ _id, listens, durationMs }) => ({ ..._id, listens, durationMs }));

// The typical week of the period: the listens of each hour of each weekday in
// the time zone of the statistics, but the hours without any. Compared with
// the usual week, the whole history up to now, unless the period has none of
// its listens or all of them.
export const getTypicalWeek = async (
  user: User,
  start: Date,
  end: Date,
  now: Date,
) => {
  const timezone = statsTimezone(user);
  const perHour = {
    $group: {
      _id: hourOfWeek(timezone),
      listens: { $sum: 1 },
      durationMs: { $sum: "$durationMs" },
    },
  };
  const [result] = await InfosModel.aggregate<{
    period: ListenedHour[];
    usual: ListenedHour[];
    clump: { listens: number; squares: number }[];
  }>([
    ...basicMatch(user._id, new Date(0), now),
    {
      $facet: {
        period: [
          { $match: { played_at: { $gt: start, $lt: end } } },
          perHour,
          { $sort: { "_id.weekday": 1, "_id.hour": 1 } },
        ],
        usual: [perHour],
        // The clump of comparedWeek, from the listens of each listened hour
        clump: [
          {
            $group: {
              _id: {
                day: dayOfListen(timezone),
                hour: { $hour: { date: "$played_at", timezone } },
              },
              listens: { $sum: 1 },
            },
          },
          {
            $group: {
              _id: null,
              listens: { $sum: "$listens" },
              squares: { $sum: { $multiply: ["$listens", "$listens"] } },
            },
          },
        ],
      },
    },
  ]);

  const hours = weekHoursOf(result?.period ?? []);
  const usual: WeekHour[] = weekHoursOf(result?.usual ?? []);
  const listens = hours.reduce((sum, hour) => sum + hour.listens, 0);
  const clump = result?.clump[0];
  return {
    hours,
    usual:
      clump && listens > 0 && listens < clump.listens
        ? comparedWeek(hours, usual, clump.squares / clump.listens)
        : null,
  };
};

// The listens of each step of the period, from an hour to a year, and the
// different songs and artists they went to: no unidentified local file among
// them, and the artists as the tops count them.
export const getVariety = async (
  user: User,
  start: Date,
  end: Date,
  timeSplit: Timesplit,
) => {
  const step = getGroupingByTimeSplit(timeSplit);
  const [result] = await InfosModel.aggregate<{
    listens: { _id: DateId | null; listens: number }[];
    songs: { _id: DateId | null; songs: number }[];
    artists: { _id: DateId | null; artists: number }[];
  }>([
    ...basicMatch(user._id, start, end),
    {
      $project: {
        ...getGroupByDateProjection(statsTimezone(user), timeSplit),
        id: 1,
        artistIds: 1,
      },
    },
    {
      $facet: {
        listens: [
          { $group: { _id: step, listens: { $sum: 1 } } },
          ...(sortByTimeSplit(
            timeSplit,
            "_id",
          ) as PipelineStage.FacetPipelineStage[]),
        ],
        songs: [
          identifiedMatch("id"),
          { $group: { _id: { step, song: "$id" } } },
          { $group: { _id: "$_id.step", songs: { $sum: 1 } } },
        ],
        artists: [
          ...(rankedCreditedArtists(
            user,
          ) as PipelineStage.FacetPipelineStage[]),
          { $group: { _id: { step, artist: "$artistIds" } } },
          { $group: { _id: "$_id.step", artists: { $sum: 1 } } },
        ],
      },
    },
  ]);

  // The steps come in the same order of fields from each facet
  const songsOf = new Map(
    result?.songs.map(({ _id, songs }) => [JSON.stringify(_id), songs]),
  );
  const artistsOf = new Map(
    result?.artists.map(({ _id, artists }) => [JSON.stringify(_id), artists]),
  );
  return (result?.listens ?? []).map(({ _id, listens }) => ({
    _id,
    listens,
    songs: songsOf.get(JSON.stringify(_id)) ?? 0,
    artists: artistsOf.get(JSON.stringify(_id)) ?? 0,
  }));
};

// The songs a period shows
const HOOKED_SHOWN = 5;

export type HookOfPeriod = CountedHook & { id: string };

// A hook or a deep dive of a song or an artist
type Strongest = Pick<CountedStretch, "plays" | "start"> & { id: string };

const strongestFirst = (a: Strongest, b: Strongest) =>
  b.plays - a.plays ||
  a.start.localeCompare(b.start) ||
  a.id.localeCompare(b.id);

// Each song or artist once, by its first stretch, the strongest first when
// they are sorted so
const strongestOfEach = <S extends Strongest>(sorted: S[]) => {
  const seen = new Set<string>();
  return sorted.filter(({ id }) => {
    const first = !seen.has(id);
    seen.add(id);
    return first;
  });
};

// The listens per day of each song or artist up to now, sorted by day: those
// left by the stages, item naming what they are listens of, and too few for
// a hook or a deep dive below minPlays.
const daysOfEach = async (
  user: User,
  now: Date,
  {
    stages,
    item,
    minPlays,
  }: { stages: PipelineStage[]; item: string; minPlays: number },
) => {
  const items = await InfosModel.aggregate<{ _id: string; days: PlaysOnDay[] }>(
    [
      ...basicMatch(user._id, new Date(0), now),
      ...stages,
      {
        $group: {
          _id: { item, day: dayOfListen(statsTimezone(user)) },
          plays: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.item",
          plays: { $sum: "$plays" },
          days: { $push: { day: "$_id.day", plays: "$plays" } },
        },
      },
      { $match: { plays: { $gte: minPlays } } },
    ],
  );
  return items.map(({ _id, days }) => ({
    _id,
    days: days.sort((a, b) => a.day.localeCompare(b.day)),
  }));
};

// The hooks and the comebacks of songs that start in the period, found over
// the whole history up to now, as the weeks before and after a period count
// too, the strongest first.
export async function hooksOfPeriod(
  user: User,
  start: Date,
  end: Date,
  now: Date,
): Promise<HookOfPeriod[]> {
  const timezone = statsTimezone(user);
  const songs = await daysOfEach(user, now, {
    stages: [identifiedMatch("id")],
    item: "$id",
    minPlays: HOOK_PLAYS,
  });

  const today = dayIn(timezone, now);
  const from = firstDayIn(timezone, start);
  const to = lastDayIn(timezone, end);
  return songs
    .flatMap(({ _id, days }) => {
      const song = findHooks(days, today, weekStartsOn(user));
      return song
        ? hooksCountedIn(song, from, to).map((hook) => ({ ...hook, id: _id }))
        : [];
    })
    .sort(strongestFirst);
}

// The songs of hooks the strongest first, each once by its strongest hook,
// the limit first or all of them.
async function hookedSongsOf(hooks: HookOfPeriod[], limit?: number) {
  const songs = strongestOfEach(hooks);
  const listed = songs.slice(0, limit ?? songs.length);
  const shown = await songsShown(listed.map(({ id }) => id));
  return {
    count: songs.length,
    items: listed.flatMap(({ id, kind, start, weeks, plays, curve }) => {
      const song = shown.get(id);
      return song ? [{ id, kind, start, weeks, plays, curve, ...song }] : [];
    }),
  };
}

// The hooks per step go by month, by year past STEP_MONTHS months
const STEP_MONTHS = 24;

// The month of a "YYYY-MM-DD" day, counted from the year 0
const monthOf = (day: string) =>
  12 * Number(day.slice(0, 4)) + Number(day.slice(5, 7)) - 1;

// The hooks of each month from a day to another, "YYYY-MM", or of each year,
// "YYYY", past STEP_MONTHS months: the first ones, those of them that clicked
// late, and the comebacks
const hooksPerStep = (hooks: HookOfPeriod[], from: string, to: string) => {
  const first = monthOf(from);
  const months = Math.max(0, monthOf(to) - first + 1);
  const steps = new Set(
    Array.from({ length: months }, (_, i) => {
      const year = String(Math.floor((first + i) / 12));
      const month = String(((first + i) % 12) + 1).padStart(2, "0");
      return months > STEP_MONTHS ? year : `${year}-${month}`;
    }),
  );
  return [...steps].map((step) => {
    const inStep = hooks.filter(({ start }) => start.startsWith(step));
    const firsts = inStep.filter(({ kind }) => kind === "first");
    return {
      step,
      firsts: firsts.length,
      clickedLate: firsts.filter(({ clickedLate }) => clickedLate).length,
      comebacks: inStep.length - firsts.length,
    };
  });
};

// The hooks of the period: how many, how they came, how long they lasted,
// how many in each of its steps up to today, and the songs of the
// strongest.
export const getHooksOfPeriod = async (
  user: User,
  start: Date,
  end: Date,
  now: Date,
) => {
  const hooks = await hooksOfPeriod(user, start, end, now);
  const { from, to } = daysOfPeriod(user, start, end, now);
  const firsts = hooks.filter((hook) => hook.kind === "first");
  // Those whose year after is over
  const yearOver = firsts.filter((hook) => hook.yearLater !== null);

  return {
    hooks: hooks.length,
    comebacks: hooks.length - firsts.length,
    clickedLate: firsts.filter((hook) => hook.clickedLate).length,
    averageWeeks:
      hooks.length > 0
        ? hooks.reduce((sum, hook) => sum + hook.weeks, 0) / hooks.length
        : null,
    yearLater: {
      kept: yearOver.filter((hook) => hook.yearLater).length,
      counted: yearOver.length,
    },
    perStep: hooksPerStep(hooks, from, to),
    songs: await hookedSongsOf(hooks, HOOKED_SHOWN),
  };
};

// The songs hooked in the period, each once by its strongest hook, the
// limit first or all of them.
export const getHookedSongs = async (
  user: User,
  start: Date,
  end: Date,
  now: Date,
  limit?: number,
) => hookedSongsOf(await hooksOfPeriod(user, start, end, now), limit);

type DiveOfPeriod = CountedStretch & { id: string };

// The artists of deep dives the strongest first, each once by its strongest,
// the limit first or all of them.
async function divedArtistsOf(dives: DiveOfPeriod[], limit?: number) {
  const artists = strongestOfEach(dives);
  const listed = artists.slice(0, limit ?? artists.length);
  const shown = await artistsShown(listed.map(({ id }) => id));
  return {
    count: artists.length,
    items: listed.flatMap(
      ({ id, kind, start, weeks, plays, ongoing, curve }) => {
        const artist = shown.get(id);
        return artist
          ? [{ id, kind, start, weeks, plays, ongoing, curve, artist }]
          : [];
      },
    ),
  };
}

// The artists whose deep dive starts in the period, the first or one after
// half a year without one, found over the whole history up to now with the
// rules of the page of an artist, but on the listens the discoveries count:
// none whose main artist is blacklisted. Each once by its strongest, the
// limit first or all of them.
export const getDeepDives = async (
  user: User,
  start: Date,
  end: Date,
  now: Date,
  limit?: number,
) => {
  const timezone = statsTimezone(user);
  const [artists, allDays] = await Promise.all([
    daysOfEach(user, now, {
      stages: rankedCreditedArtists(user),
      item: "$artistIds",
      minPlays: MIN_DIVE_PLAYS,
    }),
    InfosModel.aggregate<Plays<string>[number]>([
      ...basicMatch(user._id, new Date(0), now),
      playsPerDay(timezone),
    ]),
  ]);

  const today = dayIn(timezone, now);
  const listening = listeningOf(toDays(allDays), today);
  const from = firstDayIn(timezone, start);
  const to = lastDayIn(timezone, end);
  const dives = artists.flatMap(({ _id, days }): DiveOfPeriod[] => {
    const artist = findDives(days, listening, today, weekStartsOn(user));
    return artist
      ? countedIn(artist, artist.dives, from, to).map((dive) => ({
          ...dive,
          id: _id,
        }))
      : [];
  });
  return divedArtistsOf(dives.sort(strongestFirst), limit);
};
