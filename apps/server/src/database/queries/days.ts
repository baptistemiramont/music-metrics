import { getWithDefault } from "../../tools/env";
import { dayNumber } from "../../tools/stretches";
import { User } from "../schemas/user";

// The days of the statistics, and the streaks of days with a listen.

// The first day of the account's weeks, as MongoDB names it: Monday unless
// it chose Sunday
export const firstDayOfWeek = (user: User) =>
  user.settings.firstDayOfWeek === "sunday" ? "sunday" : "monday";

// The same day as a weekday number, 0 for Sunday
export const weekStartsOn = (user: User) =>
  firstDayOfWeek(user) === "sunday" ? 0 : 1;

export const statsTimezone = (user: User) =>
  user.settings.timezone ?? getWithDefault("TIMEZONE", "Europe/Paris");

// The day of an instant, "YYYY-MM-DD" in the time zone
export const dayIn = (timezone: string, date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

// The first day of a period starting at start, "YYYY-MM-DD" in the time zone:
// a period counts the listens after its start
export const firstDayIn = (timezone: string, start: Date) =>
  dayIn(timezone, new Date(start.getTime() + 1));

// The last day of a period ending at end, "YYYY-MM-DD" in the time zone: the
// end of a period is not in it
export const lastDayIn = (timezone: string, end: Date) =>
  dayIn(timezone, new Date(end.getTime() - 1));

// The day of a listen, "YYYY-MM-DD" in the time zone, in an aggregation
export const dayOfListen = (timezone: string) => ({
  $dateToString: { format: "%Y-%m-%d", date: "$played_at", timezone },
});

// The most days in a row with a listen, the earliest of those tied. The days
// come sorted.
export function longestStreakOf(days: string[]) {
  let best: { days: number; start: string; end: string } | null = null;
  let streak: { days: number; start: string; last: string } | null = null;
  for (const day of days) {
    streak =
      streak && dayNumber(day) - dayNumber(streak.last) === 1
        ? { days: streak.days + 1, start: streak.start, last: day }
        : { days: 1, start: day, last: day };
    if (!best || streak.days > best.days) {
      best = { days: streak.days, start: streak.start, end: day };
    }
  }
  return best;
}

// The days in a row with a listen up to today, or up to yesterday while today
// has none yet. The days come sorted, the latest first.
export function currentStreakOf(latestFirst: string[], today: string) {
  let streak = 0;
  let expected = dayNumber(today);
  for (const day of latestFirst) {
    const n = dayNumber(day);
    if (streak === 0 && n === expected - 1) {
      expected = n;
    }
    if (n !== expected) {
      break;
    }
    streak += 1;
    expected -= 1;
  }
  return streak;
}
