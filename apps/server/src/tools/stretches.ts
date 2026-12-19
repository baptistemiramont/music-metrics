// The stretches of weeks when a song or an artist was played far more than
// usual: the hooks of a song and the deep dives of an artist, each found
// with their own rules. Taken from the fork of Your Spotify by TheTastyHanuta.

export interface PlaysOnDay {
  // "YYYY-MM-DD" in the stats timezone
  day: string;
  plays: number;
}

// The first stretch, a later one after a long break, or one sooner
export type StretchKind = "first" | "comeback" | "again";

export interface Stretch {
  kind: StretchKind;
  // First day with plays
  start: string;
  // From its first week to its last
  weeks: number;
  plays: number;
  // Its last busy week is recent enough for it to go on
  ongoing: boolean;
}

// What makes a stretch. busy reads the plays per week of the item, from the
// week of its first play, and the week of a day number among them.
export interface Rules {
  busy: (
    weeks: number[],
    weekOf: (n: number) => number,
  ) => (i: number) => boolean;
  // Up to bridgeWeeks quiet weeks between busy ones stay in the stretch
  bridgeWeeks: number;
  // A stretch needs minPlays plays, quiet weeks inside it included
  minPlays: number;
  // A comeback starts at least comebackWeeks weeks after the previous stretch
  comebackWeeks: number;
}

export interface Stretches {
  // Day number of the first day of the week of the first play
  first: number;
  // Plays per week from the first week to the week of today
  weeks: number[];
  // In time order
  stretches: Stretch[];
}

const DAY_MS = 86_400_000;

// A "YYYY-MM-DD" day as days since 1970-01-01 and back, for day arithmetic
// that no time zone or DST change can shift
export const dayNumber = (day: string) =>
  Date.parse(`${day}T00:00:00Z`) / DAY_MS;
export const dayOfNumber = (n: number) =>
  new Date(n * DAY_MS).toISOString().slice(0, 10);

// The first day of day number n's week, weeks starting on weekStartsOn (0 is
// Sunday). 1970-01-01 (day 0) was a Thursday.
export const weekStartOf = (n: number, weekStartsOn: number) =>
  n - ((((n + 4 - weekStartsOn) % 7) + 7) % 7);

// Plays in week i and the weeks right before and after it
export const around = (weeks: number[], i: number) =>
  (weeks[i - 1] ?? 0) + weeks[i]! + (weeks[i + 1] ?? 0);

// The plays of an item per week, from the week of its first play to the week
// of today. days: its plays per day, sorted by day, one at least. today: the
// last day of the data, whose week counts with the plays it has.
// weekStartsOn: the first day of the week (0 is Sunday).
const playsPerWeek = (
  days: PlaysOnDay[],
  today: string,
  weekStartsOn: number,
) => {
  const numbers = days.map((d) => dayNumber(d.day));
  const first = weekStartOf(numbers[0]!, weekStartsOn);
  const weekOf = (n: number) => Math.floor((n - first) / 7);
  const weeks: number[] = Array.from(
    { length: Math.max(weekOf(dayNumber(today)), weekOf(numbers.at(-1)!)) + 1 },
    () => 0,
  );
  days.forEach((d, i) => {
    weeks[weekOf(numbers[i]!)]! += d.plays;
  });
  return { numbers, first, weekOf, weeks };
};

// The weeks of an item, for a chart
export interface Weeks {
  // First day of the week of the first play
  firstWeek: string;
  // Plays per week from firstWeek to the week of today
  weeks: number[];
}

// The weeks a curve shows before its stretch
const CURVE_WEEKS_BEFORE = 4;

// A stretch a period counts, with its curve: the plays of each week from
// CURVE_WEEKS_BEFORE weeks before its first week to its last
export interface CountedStretch extends Stretch {
  kind: "first" | "comeback";
  curve: number[];
}

// The stretches of an item a period counts, from and to "YYYY-MM-DD" both in
// it: the first and the comebacks that start in it, one played again sooner
// counting nowhere. item: the weeks the stretches were found in.
export const countedIn = (
  { firstWeek, weeks }: Weeks,
  stretches: Stretch[],
  from: string,
  to: string,
): CountedStretch[] =>
  stretches.flatMap((stretch) => {
    if (
      stretch.kind === "again" ||
      stretch.start < from ||
      stretch.start > to
    ) {
      return [];
    }
    const before =
      Math.floor((dayNumber(stretch.start) - dayNumber(firstWeek)) / 7) -
      CURVE_WEEKS_BEFORE;
    return [
      {
        ...stretch,
        kind: stretch.kind,
        curve: Array.from(
          { length: CURVE_WEEKS_BEFORE + stretch.weeks },
          (_, i) => weeks[before + i] ?? 0,
        ),
      },
    ];
  });

// The weeks of an item from its plays per day, sorted by day, null without
// any. today and weekStartsOn: as findStretches reads them.
export const weeksOf = (
  days: PlaysOnDay[],
  today: string,
  weekStartsOn: number,
): Weeks | null => {
  if (days.length === 0) {
    return null;
  }
  const { first, weeks } = playsPerWeek(days, today, weekStartsOn);
  return { firstWeek: dayOfNumber(first), weeks };
};

// days: the item's plays per day, sorted by day. today: the last day of the
// data, whose week counts with the plays it has. weekStartsOn: the first day
// of the week (0 is Sunday).
export const findStretches = (
  days: PlaysOnDay[],
  today: string,
  weekStartsOn: number,
  rules: Rules,
): Stretches | null => {
  if (days.length === 0) {
    return null;
  }
  const { numbers, first, weekOf, weeks } = playsPerWeek(
    days,
    today,
    weekStartsOn,
  );
  const busyAt = rules.busy(weeks, weekOf);
  const busy = weeks.map((_, i) => busyAt(i));

  // Runs of busy weeks, quiet stretches of up to bridgeWeeks bridged
  const runs: { from: number; to: number }[] = [];
  let quiet = 0;
  busy.forEach((isBusy, i) => {
    if (!isBusy) {
      quiet += 1;
      return;
    }
    const run = runs.at(-1);
    if (run && quiet <= rules.bridgeWeeks) {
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
    .filter((run) => run.plays >= rules.minPlays);

  const stretches = kept.map((run, i): Stretch => {
    const weekStart = first + 7 * run.from;
    const previous = kept[i - 1];
    const gap = previous ? run.from - previous.to - 1 : 0;
    return {
      kind: !previous
        ? "first"
        : gap >= rules.comebackWeeks
          ? "comeback"
          : "again",
      // Busy weeks have plays
      start: days[numbers.findIndex((n) => n >= weekStart)]!.day,
      weeks: run.to - run.from + 1,
      plays: run.plays,
      ongoing: run.to >= weeks.length - 1 - rules.bridgeWeeks,
    };
  });

  return { first, weeks, stretches };
};
