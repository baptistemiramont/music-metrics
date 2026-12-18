import { findDives, listeningOf } from "../../tools/deepDives";
import { getWithDefault } from "../../tools/env";
import { ERA_MIN_SHARE, findEras, monthRange } from "../../tools/eras";
import { PlaysOnDay } from "../../tools/stretches";
import { ArtistModel, InfosModel } from "../Models";
import { notRemoved } from "../schemas/info";
import { User } from "../schemas/user";
import {
  identified,
  onFirstRow,
  perCreditedArtist,
  unrankedArtists,
} from "./statsTools";

export const getArtists = (artistIds: string[]) =>
  ArtistModel.find({ id: { $in: artistIds } });

export const searchArtist = (str: string) =>
  ArtistModel.find({ name: { $regex: new RegExp(str, "i") }, ...identified() });

// The listens of an artist on their page: every one they are credited on, main
// or featured, whatever the blacklist, but the ones the account removed.
const listensOf = (user: User, artistId: string) => ({
  $match: { owner: user._id, artistIds: artistId, ...notRemoved },
});

export const getFirstAndLastListened = async (user: User, artistId: string) => {
  const res = await InfosModel.aggregate([
    listensOf(user, artistId),
    { $sort: { played_at: 1 } },
    // A listen whose track is missing is neither the first nor the last.
    {
      $lookup: {
        from: "tracks",
        localField: "id",
        foreignField: "id",
        as: "track",
      },
    },
    { $unwind: "$track" },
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
    listensOf(user, artistId),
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

export const getTotalListeningOfArtist = async (
  user: User,
  artistId: string,
) => {
  const res = await InfosModel.aggregate([
    listensOf(user, artistId),
    {
      $group: {
        _id: 1,
        count: { $sum: 1 },
        featured: {
          $sum: { $cond: [{ $ne: ["$primaryArtistId", artistId] }, 1, 0] },
        },
        differents: { $addToSet: "$id" },
      },
    },
    { $set: { differents: { $size: "$differents" } } },
  ]);
  return res[0];
};

export const getMostListenedAlbumOfArtist = async (
  user: User,
  artistId: string,
) => {
  const res = await InfosModel.aggregate([
    listensOf(user, artistId),
    // The album listened, which a merged version keeps
    { $group: { _id: "$albumId", count: { $sum: 1 } } },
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

// A month of a credited artist: plays, the listens the artist is credited on,
// and listens, those where they are the main artist, so that summed over the
// artists of the month each listen counts once.
type ArtistMonth = {
  _id: { month: string; artist: string };
  plays: number;
  listens: number;
};

// The eras of the artist, found against all the listening without the
// blacklisted listens, where a listen counts for each credited artist of its
// song, like the other counts of artists. A month's total counts each listen
// once. The artists that rank nowhere, the unidentified local one and the
// blacklisted ones even where featured, count in the totals but never lead.
const getErasOfArtist = (
  user: User,
  artistId: string,
  months: ArtistMonth[],
) => {
  if (months.length === 0) {
    return [];
  }
  const sorted = months.map((row) => row._id.month).sort();
  const range = monthRange(sorted[0]!, sorted.at(-1)!);
  const index = new Map(range.map((month, i) => [month, i]));
  const totals = range.map(() => 0);
  const byArtist = range.map(() => new Map<string, number>());
  const unranked = new Set(unrankedArtists(user));
  for (const { _id, plays, listens } of months) {
    const i = index.get(_id.month)!;
    totals[i]! += listens;
    if (!unranked.has(_id.artist)) {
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
// months are not set against a part of a month. Then its eras, counted for
// each credited artist, and its weeks with their deep dives, against all the
// listening without the blacklisted listens.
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
      listensOf(user, artistId),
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
    InfosModel.aggregate<ArtistMonth>([
      notBlacklisted,
      ...perCreditedArtist,
      {
        $group: {
          _id: { month: dateString("%Y-%m", timezone), artist: "$artistIds" },
          plays: { $sum: 1 },
          listens: { $sum: onFirstRow(1) },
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
        ...notRemoved,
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
    eras: getErasOfArtist(user, artistId, allMonths),
    weeks: findDives(
      toDays(item.days),
      listeningOf(toDays(allDays), today),
      today,
      WEEK_STARTS_ON,
    ),
  };
};
