// Deep dives: the stretches of weeks when an artist took a far bigger share of
// the listening than usual, found like the hooks of a song with rules of
// their own.

import {
  around,
  dayNumber,
  dayOfNumber,
  findStretches,
  PlaysOnDay,
  Stretch,
  weekStartOf,
} from "./stretches";

export interface ArtistWeeks {
  // First day of the week of the first play
  firstWeek: string;
  // Plays per week from firstWeek to the week of today
  weeks: number[];
  // In time order
  dives: Stretch[];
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
  const hot = Math.max(MIN_HOT_PLAYS, Math.round(DIVE_HOT * listening.weekly));
  const found = findStretches(days, today, weekStartsOn, {
    busy: (weeks, weekOf) => {
      const totals = weeks.map(() => 0);
      for (const d of listening.days) {
        const week = weekOf(d.n);
        if (week >= 0 && week < totals.length) {
          totals[week]! += d.plays;
        }
      }
      // Nothing is usual in the first weeks of all the listening: every
      // favourite would rise from nothing
      const warm = weekOf(
        weekStartOf(listening.start, weekStartsOn) + 7 * DIVE_USUAL_WEEKS,
      );
      return (i) => {
        if (i < warm || weeks[i] === 0) {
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
      };
    },
    bridgeWeeks: BRIDGE_WEEKS,
    minPlays: Math.max(
      MIN_DIVE_PLAYS,
      Math.round(DIVE_PLAYS * listening.weekly),
    ),
    comebackWeeks: COMEBACK_WEEKS,
  });
  return (
    found && {
      firstWeek: dayOfNumber(found.first),
      weeks: found.weeks,
      dives: found.stretches,
    }
  );
};
