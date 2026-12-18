import { PipelineStage } from "mongoose";

import {
  CountedHook,
  findHooks,
  HOOK_PLAYS,
  hooksCountedIn,
} from "../../tools/hooks";
import { dayNumber, PlaysOnDay } from "../../tools/stretches";
import { ArtistModel, InfosModel, TrackModel } from "../Models";
import { Listened } from "../schemas/recap";
import { User } from "../schemas/user";
import {
  currentStreakOf,
  dayIn,
  dayOfListen,
  lastDayIn,
  longestStreakOf,
  statsTimezone,
  WEEK_STARTS_ON,
} from "./days";
import { measuredField, most, rankedByOf } from "./ranking";
import { ItemType } from "./stats";
import {
  basicMatch,
  identifiedMatch,
  lightAlbumLookupPipeline,
  lightArtistLookupPipeline,
  lightTrackLookupPipeline,
} from "./statsTools";

interface Day extends Listened {
  day: string;
}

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
  const timezone = statsTimezone(user);
  const [days, listenedDays] = await Promise.all([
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
    InfosModel.aggregate<{ _id: string }>([
      ...basicMatch(user._id, new Date(0), now),
      { $group: { _id: dayOfListen(timezone) } },
      { $sort: { _id: -1 } },
    ]),
  ]);

  const today = dayIn(timezone, now);
  const from = dayIn(
    timezone,
    new Date(Math.max(start.getTime(), user.firstListenedAt?.getTime() ?? 0)),
  );
  const lastOfPeriod = lastDayIn(timezone, end);
  const to = lastOfPeriod < today ? lastOfPeriod : today;
  return {
    timezone,
    today,
    from,
    to,
    days,
    busiestDay: most(days, rankedByOf(user)),
    longestStreak: longestStreakOf(days.map(({ day }) => day)),
    currentStreak: currentStreakOf(
      listenedDays.map(({ _id }) => _id),
      today,
    ),
    periodDays: Math.max(0, dayNumber(to) - dayNumber(from) + 1),
  };
};

// The parts of the day, from and to an hour of the time zone of the
// statistics, the night across midnight
export const PARTS_OF_DAY = [
  { part: "morning", from: 5, to: 11 },
  { part: "afternoon", from: 11, to: 17 },
  { part: "evening", from: 17, to: 22 },
  { part: "night", from: 22, to: 5 },
] as const;

type PartOfDay = (typeof PARTS_OF_DAY)[number]["part"];

// The items each part of the day shows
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

// The items of each part of the day, ranked as the tops rank them, the
// SHOWN_PER_PART first
const bestPerPart = (
  itemType: ItemType,
  user: User,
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
      items: {
        $push: {
          id: "$_id.id",
          listens: "$listens",
          durationMs: "$durationMs",
        },
      },
    },
  },
  { $project: { items: { $slice: ["$items", SHOWN_PER_PART] } } },
];

type PerPart<T> = { _id: PartOfDay } & T;

// The songs and the artists of each part of the day the most listened to in
// the period, and all the listens of each part
export const getPartsOfDay = async (user: User, start: Date, end: Date) => {
  const [result] = await InfosModel.aggregate<{
    totals: PerPart<Listened>[];
    songs: PerPart<{ items: Counted[] }>[];
    artists: PerPart<{ items: Counted[] }>[];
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
        songs: bestPerPart(ItemType.track, user),
        artists: bestPerPart(ItemType.artist, user),
      },
    },
  ]);
  const inPart = <T>(rows: PerPart<T>[] | undefined, part: PartOfDay) =>
    rows?.find(({ _id }) => _id === part);
  const songIds = result?.songs.flatMap(({ items }) => items) ?? [];
  const artistIds = result?.artists.flatMap(({ items }) => items) ?? [];
  const [songs, artists] = await Promise.all([
    songsShown(songIds.map(({ id }) => id)),
    artistsShown(artistIds.map(({ id }) => id)),
  ]);

  return PARTS_OF_DAY.map(({ part, from, to }) => {
    const total = inPart(result?.totals, part);
    return {
      part,
      from,
      to,
      listens: total?.listens ?? 0,
      durationMs: total?.durationMs ?? 0,
      songs: (inPart(result?.songs, part)?.items ?? []).flatMap((item) => {
        const shown = songs.get(item.id);
        return shown ? [{ ...item, ...shown }] : [];
      }),
      artists: (inPart(result?.artists, part)?.items ?? []).flatMap((item) => {
        const artist = artists.get(item.id);
        return artist ? [{ ...item, artist }] : [];
      }),
    };
  });
};

// A song as the lists show it: its version, its album and its main artist
async function songsShown(ids: string[]) {
  const songs = await TrackModel.aggregate<{
    id: string;
    track: unknown;
    album: unknown;
    artist: unknown;
  }>([
    { $match: { id: { $in: ids } } },
    { $project: { _id: 0, id: 1 } },
    { $lookup: lightTrackLookupPipeline() },
    { $unwind: "$track" },
    { $lookup: lightAlbumLookupPipeline() },
    { $unwind: "$album" },
    { $lookup: lightArtistLookupPipeline() },
    { $unwind: "$artist" },
  ]);
  return new Map(songs.map(({ id, ...song }) => [id, song]));
}

// An artist as the lists show them
async function artistsShown(ids: string[]) {
  const artists = await ArtistModel.find(
    { id: { $in: ids } },
    { _id: 1, id: 1, name: 1, images: 1, genres: 1 },
  ).lean();
  return new Map(artists.map((artist) => [artist.id, artist]));
}

// The songs a period shows
const HOOKED_SHOWN = 5;

type HookOfPeriod = CountedHook & { id: string };

const strongestFirst = (a: HookOfPeriod, b: HookOfPeriod) =>
  b.plays - a.plays ||
  a.start.localeCompare(b.start) ||
  a.id.localeCompare(b.id);

// The hooks and the comebacks of songs that start in the period, found over
// the whole history up to now, as the weeks before and after a period count
// too: how many, how they came, how long they lasted, and the songs of the
// strongest, each once.
export const getHooksOfPeriod = async (
  user: User,
  start: Date,
  end: Date,
  now: Date,
) => {
  const timezone = statsTimezone(user);
  const songs = await InfosModel.aggregate<{ _id: string; days: PlaysOnDay[] }>(
    [
      ...basicMatch(user._id, new Date(0), now),
      identifiedMatch("id"),
      {
        $group: {
          _id: { id: "$id", day: dayOfListen(timezone) },
          plays: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.id",
          plays: { $sum: "$plays" },
          days: { $push: { day: "$_id.day", plays: "$plays" } },
        },
      },
      // Too few listens for a hook
      { $match: { plays: { $gte: HOOK_PLAYS } } },
    ],
  );

  const today = dayIn(timezone, now);
  const from = dayIn(timezone, start);
  const to = lastDayIn(timezone, end);
  const hooks = songs
    .flatMap(({ _id, days }) => {
      const song = findHooks(
        days.sort((a, b) => a.day.localeCompare(b.day)),
        today,
        WEEK_STARTS_ON,
      );
      return song
        ? hooksCountedIn(song, from, to).map((hook) => ({ ...hook, id: _id }))
        : [];
    })
    .sort(strongestFirst);
  const firsts = hooks.filter((hook) => hook.kind === "first");
  // Those whose year after is over
  const yearOver = firsts.filter((hook) => hook.yearLater !== null);
  // A song by its strongest hook, which comes first
  const strongest = hooks
    .filter((hook, i) => hooks.findIndex(({ id }) => id === hook.id) === i)
    .slice(0, HOOKED_SHOWN);
  const shown = await songsShown(strongest.map(({ id }) => id));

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
    songs: strongest.flatMap(({ id, kind, start: hookStart, weeks, plays }) => {
      const song = shown.get(id);
      return song
        ? [{ id, kind, start: hookStart, weeks, plays, ...song }]
        : [];
    }),
  };
};
