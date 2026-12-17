// Deep dives: the stretches of weeks when an artist took a far bigger share of
// the listening than usual. Taken from the fork of Your Spotify by
// TheTastyHanuta, where a song's hooks are found the same way.

export interface PlaysOnDay {
  // "YYYY-MM-DD" in the stats timezone
  day: string;
  plays: number;
}

// The first deep dive, a later one after a long break, or one sooner
export type DiveKind = "first" | "comeback" | "again";

export interface DeepDive {
  kind: DiveKind;
  // First day with plays
  start: string;
  // From its first week to its last
  weeks: number;
  plays: number;
  // Its last busy week is recent enough for it to go on
  ongoing: boolean;
}

export interface ArtistWeeks {
  // First day of the week of the first play
  firstWeek: string;
  // Plays per week from firstWeek to the week of today
  weeks: number[];
  // In time order
  dives: DeepDive[];
}

// All the listener's plays per day, read once for an artist's share of them
export interface Listening {
  // Day numbers and plays
  days: { n: number; plays: number }[];
  start: number;
  // Average plays a week up to today
  weekly: number;
}

// A week is busy when the artist has a play in it and, with the weeks right
// before and after it, a few plays (DIVE_HOT), DIVE_SHARE of all the plays
// then and DIVE_RISE times their usual plays (the weekly average of the
// DIVE_USUAL_WEEKS before). The last keeps a dive to the start of a long era
// instead of the whole era. A dive needs DIVE_PLAYS plays. DIVE_HOT and
// DIVE_PLAYS are shares of the listener's average week, never below
// MIN_HOT_PLAYS and MIN_DIVE_PLAYS.
const DIVE_HOT = 0.06;
const DIVE_PLAYS = 0.165;
const DIVE_SHARE = 0.04;
const DIVE_RISE = 2;
const DIVE_USUAL_WEEKS = 26;
const MIN_HOT_PLAYS = 6;
const MIN_DIVE_PLAYS = 12;
// Up to BRIDGE_WEEKS quiet weeks between busy ones stay in the dive
const BRIDGE_WEEKS = 4;
// A comeback starts at least COMEBACK_WEEKS weeks after the previous dive
const COMEBACK_WEEKS = 26;

const DAY_MS = 86_400_000;

// A "YYYY-MM-DD" day as days since 1970-01-01 and back, for day arithmetic
// that no time zone or DST change can shift
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;
const dayOfNumber = (n: number) =>
  new Date(n * DAY_MS).toISOString().slice(0, 10);

// The first day of day number n's week, weeks starting on weekStartsOn (0 is
// Sunday). 1970-01-01 (day 0) was a Thursday.
const weekStartOf = (n: number, weekStartsOn: number) =>
  n - ((((n + 4 - weekStartsOn) % 7) + 7) % 7);

// Plays in week i and the weeks right before and after it
const around = (weeks: number[], i: number) =>
  (weeks[i - 1] ?? 0) + weeks[i]! + (weeks[i + 1] ?? 0);

// allDays: all the listener's plays per day. today: the last day of the data.
export const listeningOf = (
  allDays: PlaysOnDay[],
  today: string,
): Listening => {
  const days = allDays.map((d) => ({ n: dayNumber(d.day), plays: d.plays }));
  const start = days.reduce((min, d) => Math.min(min, d.n), Infinity);
  const plays = days.reduce((sum, d) => sum + d.plays, 0);
  const weeks = Math.max(1, (dayNumber(today) - start + 1) / 7);
  return { days, start, weekly: plays / weeks };
};

// days: the artist's plays per day, sorted by day. today: the last day of the
// data, whose week counts with the plays it has. weekStartsOn: the first day
// of the week (0 is Sunday).
export const findDives = (
  days: PlaysOnDay[],
  listening: Listening,
  today: string,
  weekStartsOn: number,
): ArtistWeeks | null => {
  if (days.length === 0) {
    return null;
  }
  const numbers = days.map((d) => dayNumber(d.day));
  const first = weekStartOf(numbers[0]!, weekStartsOn);
  const last = dayNumber(today);
  const weekOf = (n: number) => Math.floor((n - first) / 7);
  const weeks: number[] = Array.from(
    { length: Math.max(weekOf(last), weekOf(numbers.at(-1)!)) + 1 },
    () => 0,
  );
  days.forEach((d, i) => {
    weeks[weekOf(numbers[i]!)]! += d.plays;
  });
  const totals = weeks.map(() => 0);
  for (const d of listening.days) {
    const week = weekOf(d.n);
    if (week >= 0 && week < totals.length) {
      totals[week]! += d.plays;
    }
  }

  const hot = Math.max(MIN_HOT_PLAYS, Math.round(DIVE_HOT * listening.weekly));
  const minPlays = Math.max(
    MIN_DIVE_PLAYS,
    Math.round(DIVE_PLAYS * listening.weekly),
  );
  // Nothing is usual in the first weeks of all the listening: every favourite
  // would rise from nothing
  const warm = weekOf(
    weekStartOf(listening.start, weekStartsOn) + 7 * DIVE_USUAL_WEEKS,
  );
  const busy = weeks.map((plays, i) => {
    if (i < warm || plays === 0) {
      return false;
    }
    const before = weeks.slice(
      Math.max(0, i - 1 - DIVE_USUAL_WEEKS),
      Math.max(0, i - 1),
    );
    const usual = before.reduce((a, b) => a + b, 0) / DIVE_USUAL_WEEKS;
    const near = around(weeks, i);
    return (
      near >= hot &&
      near >= DIVE_SHARE * around(totals, i) &&
      near >= DIVE_RISE * 3 * usual
    );
  });

  // Runs of busy weeks, quiet stretches of up to BRIDGE_WEEKS bridged
  const runs: { from: number; to: number }[] = [];
  let quiet = 0;
  busy.forEach((isBusy, i) => {
    if (!isBusy) {
      quiet += 1;
      return;
    }
    const run = runs.at(-1);
    if (run && quiet <= BRIDGE_WEEKS) {
      run.to = i;
    } else {
      runs.push({ from: i, to: i });
    }
    quiet = 0;
  });
  const kept = runs
    .map((run) => ({
      ...run,
      plays: weeks.slice(run.from, run.to + 1).reduce((a, b) => a + b, 0),
    }))
    .filter((run) => run.plays >= minPlays);

  const dives = kept.map((run, i): DeepDive => {
    const weekStart = first + 7 * run.from;
    const previous = kept[i - 1];
    const gap = previous ? run.from - previous.to - 1 : 0;
    return {
      kind: !previous ? "first" : gap >= COMEBACK_WEEKS ? "comeback" : "again",
      // Busy weeks have plays
      start: days[numbers.findIndex((n) => n >= weekStart)]!.day,
      weeks: run.to - run.from + 1,
      plays: run.plays,
      ongoing: run.to >= weeks.length - 1 - BRIDGE_WEEKS,
    };
  });

  return { firstWeek: dayOfNumber(first), weeks, dives };
};
