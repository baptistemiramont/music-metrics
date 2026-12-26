import type {
  DeepDive,
  Era,
  Stretch,
  TimelineCount,
  TimelineCounts,
  Weeks,
} from "@music-metrics/contract";
import type { User } from "./redux/modules/user/types";
import { type WeekStartsOn, weekStartOf } from "./week.ts";

// Plays, or minutes when the stats are by duration
export type Measure = User["settings"]["metricUsed"];

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

const valueOf = (
  row: { plays: number; durationMs: number } | undefined,
  measure: Measure,
) => {
  if (!row) {
    return 0;
  }
  return measure === "number"
    ? row.plays
    : Math.floor(row.durationMs / MINUTE_MS);
};

// A percentage with one decimal
const percent = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;

// "YYYY-MM" as a number of months, for month arithmetic
export const monthNumber = (month: string) => {
  const [year, m] = month.split("-").map(Number);
  return year! * 12 + m! - 1;
};
const monthOfNumber = (n: number) =>
  `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
// The month of a count of the timeline, "YYYY-MM"
export const monthKey = ({ year, month }: { year: number; month: number }) =>
  `${year}-${String(month).padStart(2, "0")}`;

// The months from the first one of the item to the month of today, each with
// the item's plays or minutes and their share of all the listening that month
export function monthRows(
  timeline: Pick<TimelineCounts, "months"> & {
    overall: Pick<TimelineCounts, "months">;
    today: string;
  },
  measure: Measure,
) {
  const first = timeline.months[0];
  if (!first) {
    return [];
  }
  const item = new Map(timeline.months.map((row) => [monthKey(row._id), row]));
  const overall = new Map(
    timeline.overall.months.map((row) => [monthKey(row._id), row]),
  );
  const from = monthNumber(monthKey(first._id));
  const to = monthNumber(timeline.today);
  return Array.from({ length: Math.max(0, to - from) + 1 }, (_, x) => {
    const month = monthOfNumber(from + x);
    const y = valueOf(item.get(month), measure);
    return {
      x,
      month,
      y,
      share: percent(y, valueOf(overall.get(month), measure)),
    };
  });
}

// The share of each key (a weekday or an hour) in the item's listening, and
// in all the listening of the same months
export function shares(
  keys: number[],
  item: TimelineCount<number>[],
  overall: TimelineCount<number>[],
  measure: Measure,
) {
  const total = (rows: TimelineCount<number>[]) =>
    rows.reduce((sum, row) => sum + valueOf(row, measure), 0);
  const itemTotal = total(item);
  const overallTotal = total(overall);
  const of = (rows: TimelineCount<number>[], key: number) =>
    valueOf(
      rows.find((row) => row._id === key),
      measure,
    );
  return keys.map((key) => ({
    x: key,
    y: percent(of(item, key), itemTotal),
    usual: percent(of(overall, key), overallTotal),
  }));
}

// This month may not have enough plays yet to lead: an era that led the
// month before still goes on. today: "YYYY-MM-DD".
export const isOngoing = (era: Pick<Era, "to">, today: string) =>
  monthNumber(era.to) >= monthNumber(today) - 1;

// A first deep dive from two months before an era to its end started it
export const startsEra = (
  dive: Pick<DeepDive, "start"> | undefined,
  eras: Pick<Era, "from" | "to">[],
) => {
  if (!dive) {
    return false;
  }
  const start = monthNumber(dive.start.slice(0, 7));
  return eras.some(
    (era) => start >= monthNumber(era.from) - 2 && start <= monthNumber(era.to),
  );
};

const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;
const dayOfNumber = (n: number) => new Date(n * DAY_MS).toISOString();

// The weeks from the first one, each with the stretch it is part of, a deep
// dive of an artist or a hook of a song
export function weekRows<Of extends Pick<Stretch, "start" | "weeks">>(
  weeks: Weeks,
  stretches: Of[],
) {
  const first = dayNumber(weeks.firstWeek);
  const spans = stretches.map((stretch) => {
    const from = Math.floor((dayNumber(stretch.start) - first) / 7);
    return { stretch, from, to: from + stretch.weeks - 1 };
  });
  return weeks.weeks.map((y, x) => ({
    x,
    y,
    stretch: spans.find((span) => x >= span.from && x <= span.to)?.stretch,
  }));
}

// The months of a deep dive or a hook, "YYYY-MM": from its first listen to
// the end of its last week, this month at most
export const stretchMonths = (
  stretch: Pick<Stretch, "start" | "weeks">,
  today: string,
  weekStartsOn: WeekStartsOn,
) => {
  const weekStart = weekStartOf(dayNumber(stretch.start), weekStartsOn);
  const end = dayOfNumber(weekStart + 7 * stretch.weeks - 1).slice(0, 7);
  const thisMonth = today.slice(0, 7);
  return {
    from: stretch.start.slice(0, 7),
    to: end < thisMonth ? end : thisMonth,
  };
};
