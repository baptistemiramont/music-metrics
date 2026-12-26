// The calendar of the listening of a period, a year at a time: a cell per day,
// week after week, shaded by the listening of the day. The days are
// "YYYY-MM-DD" of the time zone of the statistics, counted in UTC whatever the
// zone of the browser.

import { type WeekStartsOn, weekStartOf } from "./week.ts";

export interface CalendarCell {
  day: string;
  value: number;
  // 0 without listening, then 1 to 4 by its rank among the days with some
  level: number;
  // Whether it is the first day shown of its month
  startsMonth: boolean;
}

export interface Calendar {
  // Weeks of 7 days from the first day of the week, null for the days not
  // shown
  weeks: (CalendarCell | null)[][];
  // The week of the first day shown of each month
  months: { year: number; month: number; week: number }[];
}

const DAY_MS = 86_400_000;
// The shades of a day with listening, from the least to the most
export const LEVELS = 4;

const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;
const dayOfNumber = (n: number) =>
  new Date(n * DAY_MS).toISOString().slice(0, 10);

// The years a period spans, the latest first. first and last are its days.
export const calendarYears = (first: string, last: string) => {
  const from = Number(first.slice(0, 4));
  return Array.from(
    { length: Number(last.slice(0, 4)) - from + 1 },
    (_, i) => from + i,
  ).reverse();
};

// The level of a value among values, as the calendar shades a day: 0
// without listening, then 1 to 4 by the share of the values with listening at
// or under it
export const levelsAmong = (values: number[]) => {
  const listened = values.filter((value) => value > 0).sort((a, b) => a - b);
  return (value: number) => {
    if (value <= 0) {
      return 0;
    }
    const atOrUnder = listened.filter((other) => other <= value).length;
    return Math.ceil((LEVELS * atOrUnder) / listened.length);
  };
};

// The days of the period in the year, each with its value in values, which
// holds the days with listening.
export function calendarOf(
  first: string,
  last: string,
  year: number,
  values: Record<string, number>,
  weekStartsOn: WeekStartsOn,
): Calendar {
  const from = Math.max(dayNumber(first), dayNumber(`${year}-01-01`));
  const to = Math.min(dayNumber(last), dayNumber(`${year}-12-31`));
  const start = weekStartOf(from, weekStartsOn);

  const levelOf = levelsAmong(
    Object.entries(values)
      .filter(([day]) => dayNumber(day) >= from && dayNumber(day) <= to)
      .map(([, value]) => value),
  );

  const weeks: (CalendarCell | null)[][] = [];
  const months: Calendar["months"] = [];
  for (let n = start; n <= to; n += 1) {
    const week = Math.floor((n - start) / 7);
    weeks[week] ??= [];
    if (n < from) {
      weeks[week].push(null);
      continue;
    }
    const day = dayOfNumber(n);
    const value = values[day] ?? 0;
    const startsMonth = n === from || day.endsWith("-01");
    weeks[week].push({ day, value, level: levelOf(value), startsMonth });
    if (startsMonth) {
      months.push({
        year: Number(day.slice(0, 4)),
        month: Number(day.slice(5, 7)),
        week,
      });
    }
  }
  const lastWeek = weeks.at(-1);
  while (lastWeek && lastWeek.length < 7) {
    lastWeek.push(null);
  }
  return { weeks, months };
}

// The most weeks a month touches
const MOST_WEEKS_IN_ROWS = 6;

// Whether the weeks run in rows, as on a wall calendar, rather than in
// columns, where so few would leave most of the width empty
export const weeksRunInRows = ({ weeks }: Calendar) =>
  weeks.length <= MOST_WEEKS_IN_ROWS;

// How far ahead of UTC the time zone is at an instant, in milliseconds, the
// instant on a whole second
const offsetAt = (timezone: string, instant: number) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(instant)
      .map(({ type, value }) => [type, Number(value)]),
  );
  return (
    Date.UTC(
      parts.year!,
      parts.month! - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    ) - instant
  );
};

// The first instant of a day in the time zone: its midnight with the offset
// of the night before, then with the offset at the instant that gives, which
// differs when the clocks change that night
const startOfDayIn = (timezone: string, day: string) => {
  const midnight = Date.parse(`${day}T00:00:00Z`);
  return midnight - offsetAt(timezone, midnight - offsetAt(timezone, midnight));
};

// A day of the time zone of the statistics as the instants it runs between,
// for the tops of the app to cover the day the calendar shows
export const instantsOfDay = (timezone: string, day: string) => ({
  start: new Date(startOfDayIn(timezone, day)),
  end: new Date(startOfDayIn(timezone, dayOfNumber(dayNumber(day) + 1)) - 1),
});
