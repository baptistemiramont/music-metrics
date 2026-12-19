import { PlaysOnDay } from "../../tools/stretches";
import { InfosModel } from "../Models";
import { notRemoved } from "../schemas/info";
import { User } from "../schemas/user";
import { dayIn, dayOfListen, statsTimezone } from "./days";
import { monthOfListen } from "./eras";

// How an artist, a song or an album was listened to over its whole history,
// as their pages show it.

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

// The plays of each day, "YYYY-MM-DD" in the stats timezone
export const playsPerDay = (timezone: string) => ({
  $group: { _id: dayOfListen(timezone), plays: { $sum: 1 } },
});

export type Plays<Id> = { _id: Id; plays: number }[];

export const toDays = (rows: Plays<string>): PlaysOnDay[] =>
  rows.map((row) => ({ day: row._id, plays: row.plays }));

const monthKey = ({ year, month }: { year: number; month: number }) =>
  `${year}-${String(month).padStart(2, "0")}`;

// More than a month, to read whole months around two listens
const MONTH_MARGIN_MS = 32 * 86_400_000;

// The months, weekdays and hours of the listens of an item, those listens
// matches, and those of all the account in the same whole months, so a share
// never exceeds 100% and the first and last months are not set against a part
// of a month. Then the plays of the item each day, sorted by day, and today,
// "YYYY-MM-DD", the day they run to. Null for an item never listened to.
export const timelineOf = async (
  user: User,
  listens: { $match: object },
  now: Date,
) => {
  const timezone = statsTimezone(user);
  const [item] = await InfosModel.aggregate<
    TimelineFacets & {
      range: { first: Date; last: Date }[];
      days: Plays<string>;
    }
  >([
    listens,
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
        days: [playsPerDay(timezone), { $sort: { _id: 1 } }],
      },
    },
  ]);
  const range = item?.range[0];
  const firstMonth = item?.months[0];
  const lastMonth = item?.months.at(-1);
  if (!item || !range || !firstMonth || !lastMonth) {
    return null;
  }
  const month = monthOfListen(timezone);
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

  const { months, weekdays, hours } = item;
  return {
    months,
    weekdays,
    hours,
    overall: overall!,
    today: dayIn(timezone, now),
    days: toDays(item.days),
  };
};
