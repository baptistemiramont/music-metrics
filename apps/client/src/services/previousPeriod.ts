import { subDays, subMonths, subWeeks, subYears } from "date-fns";
import { getPercentMore } from "./numbers.ts";

interface Period {
  start: Date;
  end: Date;
}

// The unit before, by the unit of a period up to now: a shorter month before
// ends on its last day
const ONE_BEFORE: Record<string, (date: Date, amount: number) => Date> = {
  day: subDays,
  week: subWeeks,
  month: subMonths,
  year: subYears,
};

// The Previous period of a period, by its unit ("day", "week", "month",
// "year" for today, this week, this month, this year, "period" for any other):
// the same stretch of the unit before, up to the same date and hour of the
// clock, or the same length just before
export function previousPeriodOf({ start, end }: Period, unit: string): Period {
  const oneBefore = ONE_BEFORE[unit];
  if (oneBefore) {
    return { start: oneBefore(start, 1), end: oneBefore(end, 1) };
  }
  const length = end.getTime() - start.getTime();
  return { start: new Date(start.getTime() - length), end: start };
}

// The change of a total from its Previous period, in percents, null when the
// Previous period has no listen to compare with
export const changeFrom = (previous: number, now: number) =>
  previous === 0 ? null : getPercentMore(previous, now);
