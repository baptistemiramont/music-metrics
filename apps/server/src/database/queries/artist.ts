import { findDives, listeningOf, PlaysOnDay } from "../../tools/deepDives";
import { getWithDefault } from "../../tools/env";
import { ERA_MIN_SHARE, findEras, monthRange } from "../../tools/eras";
import { UNIDENTIFIED_LOCAL_ID } from "../../tools/localFiles";
import { Timesplit } from "../../tools/types";
import { ArtistModel, InfosModel } from "../Models";
import { User } from "../schemas/user";
import {
  getGroupByDateProjection,
  getGroupingByTimeSplit,
  identified,
} from "./statsTools";

export const getArtists = (artistIds: string[]) =>
  ArtistModel.find({ id: { $in: artistIds } });

export const searchArtist = (str: string) =>
  ArtistModel.find({ name: { $regex: new RegExp(str, "i") }, ...identified() });

const getArtistInfos = (artistId: string) => [
  {
    $lookup: {
      from: "tracks",
      let: { targetId: "$id" },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: ["$id", "$$targetId"] },
                { $eq: [{ $first: "$artists" }, artistId] },
              ],
            },
          },
        },
        { $project: { trackId: "$id", artistId: { $first: "$artists" } } },
      ],
      as: "artistInfos",
    },
  },
  { $match: { "artistInfos.artistId": { $exists: true } } },
  { $unwind: "$artistInfos" },
];

export const getFirstAndLastListened = async (user: User, artistId: string) => {
  // Non sense to compute blacklist here
  const res = await InfosModel.aggregate([
    { $match: { owner: user._id, primaryArtistId: artistId } },
    ...getArtistInfos(artistId),
    { $sort: { played_at: 1 } },
    {
      $group: {
        _id: null,
        first: { $first: "$$ROOT" },
        last: { $last: "$$ROOT" },
      },
    },
    ...["first", "last"]
      .map((e) => [
        {
          $lookup: {
            from: "tracks",
            localField: `${e}.artistInfos.trackId`,
            foreignField: "id",
            as: `${e}.track`,
          },
        },
        { $unwind: `$${e}.track` },
        {
          $lookup: {
            from: "albums",
            localField: `${e}.track.album`,
            foreignField: "id",
            as: `${e}.track.album`,
          },
        },
        { $unwind: `$${e}.track.album` },
      ])
      .flat(1),
  ]);
  return res[0];
};

export const getMostListenedSongOfArtist = async (
  user: User,
  artistId: string,
  count: number,
) => {
  const res = await InfosModel.aggregate([
    // Non sense to compute blacklist here
    { $match: { owner: user._id, primaryArtistId: artistId } },
    ...getArtistInfos(artistId),
    { $group: { _id: "$id", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: count },
    {
      $lookup: {
        from: "tracks",
        localField: "_id",
        foreignField: "id",
        as: "track",
      },
    },
    { $unwind: "$track" },
    {
      $lookup: {
        from: "albums",
        localField: "track.album",
        foreignField: "id",
        as: "track.album",
      },
    },
    { $unwind: "$track.album" },
  ]);
  return res;
};

export const bestPeriodOfArtist = async (user: User, artistId: string) => {
  // Non sense to compute blacklist here
  const res = await InfosModel.aggregate([
    { $match: { owner: user._id, primaryArtistId: artistId } },
    ...getArtistInfos(artistId),
    {
      $project: {
        ...getGroupByDateProjection(user.settings.timezone),
        artistInfos: 1,
      },
    },
    {
      $group: { _id: null, items: { $push: "$$CURRENT" }, total: { $sum: 1 } },
    },
    { $unwind: "$items" },
    {
      $group: {
        _id: getGroupingByTimeSplit(Timesplit.month, "items"),
        artist: { $last: "$items" },
        count: { $sum: 1 },
        total: { $last: "$total" },
      },
    },
    { $sort: { count: -1 } },
    { $limit: 2 },
  ]);
  return res;
};

export const getTotalListeningOfArtist = async (
  user: User,
  artistId: string,
) => {
  // Non sense to compute blacklist here
  const res = await InfosModel.aggregate([
    { $match: { owner: user._id, primaryArtistId: artistId } },
    ...getArtistInfos(artistId),
    {
      $group: { _id: 1, count: { $sum: 1 }, differents: { $addToSet: "$id" } },
    },
    { $unwind: "$differents" },
    {
      $group: {
        _id: "$_id",
        count: { $first: "$count" },
        differents: { $sum: 1 },
      },
    },
  ]);
  return res[0];
};

export const getMostListenedAlbumOfArtist = async (
  user: User,
  artistId: string,
) => {
  const res = await InfosModel.aggregate([
    { $match: { owner: user._id, primaryArtistId: artistId } },
    {
      $lookup: {
        from: "tracks",
        localField: "id",
        foreignField: "id",
        as: "track",
      },
    },
    { $group: { _id: "$track.album", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    {
      $lookup: {
        from: "albums",
        localField: "_id",
        foreignField: "id",
        as: "album",
      },
    },
    { $unwind: "$album" },
    { $limit: 10 },
  ]);
  return res;
};

export const getDayRepartitionOfArtist = (user: User, artistId: string) =>
  // Non sense to compute blacklist here
  InfosModel.aggregate([
    { $match: { owner: user._id, primaryArtistId: artistId } },
    { $addFields: getGroupByDateProjection(user.settings.timezone) },
    ...getArtistInfos(artistId),
    {
      $lookup: {
        from: "tracks",
        localField: "artistInfos.trackId",
        foreignField: "id",
        as: "track",
      },
    },
    { $unwind: "$track" },
    {
      $group: {
        _id: "$hour",
        count: { $sum: 1 },
        duration: { $sum: "$track.duration_ms" },
      },
    },
    { $sort: { _id: 1 } },
  ]);

// Weeks start on Sunday, like the "this week" period of the client
const WEEK_STARTS_ON = 0;

type Counted<Id> = { _id: Id; plays: number; durationMs: number }[];

type TimelineFacets = {
  months: Counted<{ year: number; month: number }>;
  weekdays: Counted<number>;
  hours: Counted<number>;
};

// Plays and time per month, ISO weekday (1 is Monday) and hour, in the stats
// timezone. Embedded _id documents sort field by field, so months sort by
// year first.
const timelineFacets = (timezone: string) => {
  const count = (key: object) => [
    {
      $group: {
        _id: key,
        plays: { $sum: 1 },
        durationMs: { $sum: "$durationMs" },
      },
    },
    { $sort: { _id: 1 as const } },
  ];
  return {
    months: count({
      year: { $year: { date: "$played_at", timezone } },
      month: { $month: { date: "$played_at", timezone } },
    }),
    weekdays: count({ $isoDayOfWeek: { date: "$played_at", timezone } }),
    hours: count({ $hour: { date: "$played_at", timezone } }),
  };
};

const dateString = (format: string, timezone: string) => ({
  $dateToString: { format, date: "$played_at", timezone },
});

// Today, "YYYY-MM-DD" in the timezone
const dayIn = (timezone: string, date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

// The eras of the artist, found against all the listening without the
// blacklisted listens. The unidentified local files count in the months'
// plays but never lead them, being several artists under a single id.
const getErasOfArtist = (
  artistId: string,
  months: { _id: { month: string; artist: string }; plays: number }[],
) => {
  if (months.length === 0) {
    return [];
  }
  const sorted = months.map((row) => row._id.month).sort();
  const range = monthRange(sorted[0]!, sorted.at(-1)!);
  const index = new Map(range.map((month, i) => [month, i]));
  const totals = range.map(() => 0);
  const byArtist = range.map(() => new Map<string, number>());
  for (const { _id, plays } of months) {
    const i = index.get(_id.month)!;
    totals[i]! += plays;
    if (_id.artist !== UNIDENTIFIED_LOCAL_ID) {
      byArtist[i]!.set(_id.artist, plays);
    }
  }
  return findEras(range, byArtist, totals, ERA_MIN_SHARE)
    .filter((era) => era.key === artistId)
    .map(({ from, to, plays, total }) => ({ from, to, plays, total }));
};

type Plays<Id> = { _id: Id; plays: number }[];

const monthKey = ({ year, month }: { year: number; month: number }) =>
  `${year}-${String(month).padStart(2, "0")}`;

// More than a month, to read whole months around two listens
const MONTH_MARGIN_MS = 32 * 86_400_000;

// How the artist was listened to over its whole history, like the rest of
// its page: its listens with blacklisted ones, and those of all the user in
// the same whole months, so a share never exceeds 100% and the first and last
// months are not set against a part of a month. Then its eras and its weeks
// with their deep dives, against all the listening without the blacklisted
// listens.
export const getArtistTimeline = async (user: User, artistId: string) => {
  const timezone =
    user.settings.timezone ?? getWithDefault("TIMEZONE", "Europe/Paris");
  const notBlacklisted = {
    $match: { owner: user._id, blacklistedBy: { $exists: 0 } },
  };
  const perDay = {
    $group: { _id: dateString("%Y-%m-%d", timezone), plays: { $sum: 1 } },
  };
  // All the listening in plain aggregations: the single result of a $facet
  // is capped at 16 MB, which years of artists per month can outgrow
  const [[item], allMonths, allDays] = await Promise.all([
    InfosModel.aggregate<
      TimelineFacets & {
        range: { first: Date; last: Date }[];
        days: Plays<string>;
      }
    >([
      { $match: { owner: user._id, primaryArtistId: artistId } },
      ...getArtistInfos(artistId),
      {
        $facet: {
          ...timelineFacets(timezone),
          range: [
            {
              $group: {
                _id: null,
                first: { $min: "$played_at" },
                last: { $max: "$played_at" },
              },
            },
          ],
          days: [perDay, { $sort: { _id: 1 } }],
        },
      },
    ]),
    InfosModel.aggregate<{
      _id: { month: string; artist: string };
      plays: number;
    }>([
      notBlacklisted,
      {
        $group: {
          _id: {
            month: dateString("%Y-%m", timezone),
            artist: "$primaryArtistId",
          },
          plays: { $sum: 1 },
        },
      },
    ]),
    InfosModel.aggregate<Plays<string>[number]>([notBlacklisted, perDay]),
  ]);
  const range = item?.range[0];
  const firstMonth = item?.months[0];
  const lastMonth = item?.months.at(-1);
  if (!item || !range || !firstMonth || !lastMonth) {
    return null;
  }
  const month = dateString("%Y-%m", timezone);
  const [overall] = await InfosModel.aggregate<TimelineFacets>([
    {
      $match: {
        owner: user._id,
        played_at: {
          $gte: new Date(range.first.getTime() - MONTH_MARGIN_MS),
          $lte: new Date(range.last.getTime() + MONTH_MARGIN_MS),
        },
      },
    },
    {
      $match: {
        $expr: {
          $and: [
            { $gte: [month, monthKey(firstMonth._id)] },
            { $lte: [month, monthKey(lastMonth._id)] },
          ],
        },
      },
    },
    { $facet: timelineFacets(timezone) },
  ]);

  const today = dayIn(timezone, new Date());
  const toDays = (rows: Plays<string>): PlaysOnDay[] =>
    rows.map((row) => ({ day: row._id, plays: row.plays }));
  const { months, weekdays, hours } = item;
  return {
    months,
    weekdays,
    hours,
    overall: overall!,
    today,
    eras: getErasOfArtist(artistId, allMonths),
    weeks: findDives(
      toDays(item.days),
      listeningOf(toDays(allDays), today),
      today,
      WEEK_STARTS_ON,
    ),
  };
};
