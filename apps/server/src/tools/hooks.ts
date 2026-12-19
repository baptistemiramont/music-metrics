// Hooks: the stretches of weeks when a song was played about twice a week or
// more, found like the deep dives of an artist with rules of their own.

import {
  around,
  dayNumber,
  dayOfNumber,
  findStretches,
  PlaysOnDay,
  Rules,
  Stretch,
  Weeks,
} from "./stretches";

export interface SongHooks {
  // In time order
  hooks: Stretch[];
  // Its first hook started LATE_DAYS days or more after its first listen
  clickedLate: boolean;
  // Played in the YEAR_LATER_DAYS days from a year after its first hook,
  // null without a hook or before those days are over
  yearLater: boolean | null;
}

// A hook a period counts, and what its song tells on its first hook only
export interface CountedHook extends Stretch {
  kind: "first" | "comeback";
  clickedLate: boolean;
  // Null on a comeback
  yearLater: boolean | null;
}

// A week is busy with a listen in it and HOT_PLAYS listens in it and the weeks
// right before and after it, about 2 a week
const HOT_PLAYS = 6;
// Up to BRIDGE_WEEKS quiet weeks between busy ones stay in the hook
const BRIDGE_WEEKS = 4;
// A hook needs HOOK_PLAYS listens, quiet weeks inside it included
export const HOOK_PLAYS = 12;
// A comeback starts at least COMEBACK_WEEKS weeks after the previous hook
const COMEBACK_WEEKS = 12;
// A song clicked late when its first hook starts LATE_DAYS days or more after
// its first listen
const LATE_DAYS = 60;
// A song is still there when played in the YEAR_LATER_DAYS days from a year
// after its first hook
const YEAR_LATER_DAYS = 90;

const HOOK_RULES: Rules = {
  busy: (weeks) => (i) => weeks[i]! > 0 && around(weeks, i) >= HOT_PLAYS,
  bridgeWeeks: BRIDGE_WEEKS,
  minPlays: HOOK_PLAYS,
  comebackWeeks: COMEBACK_WEEKS,
};

// The weeks of a song with its hooks, for its chart
export interface SongWeeks extends Weeks {
  // In time order
  hooks: Stretch[];
}

// days: the song's listens per day, sorted by day. today: the last day of the
// data, whose week counts with the listens it has. weekStartsOn: the first day
// of the week (0 is Sunday).
export const findHooks = (
  days: PlaysOnDay[],
  today: string,
  weekStartsOn: number,
): SongHooks | null => {
  const found = findStretches(days, today, weekStartsOn, HOOK_RULES);
  if (!found) {
    return null;
  }
  const first = found.stretches[0];
  if (!first) {
    return { hooks: [], clickedLate: false, yearLater: null };
  }
  const start = dayNumber(first.start);
  const yearOn = start + 365;
  const played = days.map((d) => dayNumber(d.day));
  return {
    hooks: found.stretches,
    clickedLate: start - played[0]! >= LATE_DAYS,
    yearLater:
      yearOn + YEAR_LATER_DAYS - 1 > dayNumber(today)
        ? null
        : played.some((n) => n >= yearOn && n < yearOn + YEAR_LATER_DAYS),
  };
};

// The weeks of a song and its hooks, from its listens per day as findHooks
// reads them
export const songWeeksOf = (
  days: PlaysOnDay[],
  today: string,
  weekStartsOn: number,
): SongWeeks | null => {
  const found = findStretches(days, today, weekStartsOn, HOOK_RULES);
  return (
    found && {
      firstWeek: dayOfNumber(found.first),
      weeks: found.weeks,
      hooks: found.stretches,
    }
  );
};

// The hooks of a song a period counts, from and to "YYYY-MM-DD" both in it:
// the first and the comebacks that start in it, a hook played again sooner
// counting nowhere
export const hooksCountedIn = (
  { hooks, clickedLate, yearLater }: SongHooks,
  from: string,
  to: string,
): CountedHook[] =>
  hooks.flatMap((hook) =>
    hook.kind === "again" || hook.start < from || hook.start > to
      ? []
      : [
          {
            ...hook,
            kind: hook.kind,
            clickedLate: hook.kind === "first" && clickedLate,
            yearLater: hook.kind === "first" ? yearLater : null,
          },
        ],
  );
