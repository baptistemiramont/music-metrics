import { Album, Artist, DateId, Timesplit, Track } from "../types";
import type { CountedList } from "./discoveries";
import { get } from "./http";
import { Listened } from "./recap";

// The listens of a day, "YYYY-MM-DD" of the time zone of the statistics.
export interface ListeningDay extends Listened {
  day: string;
}

// The days of the period with a listen, and what they tell. The current
// streak runs up to today whatever the period, the longest stays in it.
export interface ListeningDays {
  // The time zone of the statistics, and the day of now in it
  timezone: string;
  today: string;
  // The days of the period, both included: from the first listen of the
  // account or the start of the period, to today or its last day
  from: string;
  to: string;
  days: ListeningDay[];
  busiestDay: ListeningDay | null;
  longestStreak: { days: number; start: string; end: string } | null;
  currentStreak: number;
  // From from to to
  periodDays: number;
}

export type PartOfDay = "morning" | "afternoon" | "evening" | "night";

interface Counted extends Listened {
  id: string;
}

// A song as the lists show it: its version, its album and its main artist.
export interface ShownSong {
  track: Track;
  album: Album;
  artist: Artist;
}

export type PartSong = Counted & ShownSong;
export type PartArtist = Counted & { artist: Artist };

// A part of the day, from and to an hour, its listens and its songs and its
// artists the most listened to, the first of them.
export interface PartOfDayListening extends Listened {
  part: PartOfDay;
  from: number;
  to: number;
  songs: CountedList<PartSong>;
  artists: CountedList<PartArtist>;
}

// What the list of a part of the day holds
export type PartList = "songs" | "artists";

// An hour of a weekday, from 1 on Monday to 7 on Sunday, and its listening
export interface WeekHour extends Listened {
  weekday: number;
  hour: number;
}

// An hour of the typical week of the period against the usual week, in
// listens
export interface ComparedHour {
  weekday: number;
  hour: number;
  listens: number;
  // Its share of the usual week, in listens of the period
  expected: number;
  // Its listens over the expected ones, null when chance could make the gap
  ratio: number | null;
  // Too few listens expected to tell it from the usual
  tooFew: boolean;
}

// The weekdays or the weekend at a part of the day, and the points of the
// listening it gained on the usual week, negative when it lost some
export interface WeekBlock {
  weekend: boolean;
  part: PartOfDay;
  points: number;
}

// The typical week of the period, its hours with a listen. Compared with the
// usual week, the whole history up to now, unless the period has none of its
// listens or all of them.
export interface TypicalWeek {
  hours: WeekHour[];
  usual: {
    // The 168 hours of the week, from Monday at 0
    hours: ComparedHour[];
    // The blocks that gained and lost the most, if one stands out
    more: WeekBlock | null;
    fewer: WeekBlock | null;
  } | null;
}

// The listens of a step of the period and the different songs and artists
// they went to
export interface VarietyStep {
  _id: DateId | null;
  listens: number;
  songs: number;
  artists: number;
}

// A song that hooked the account, or came back, in the period, by its
// strongest hook there.
export interface HookedSong extends ShownSong {
  id: string;
  kind: "first" | "comeback";
  start: string;
  weeks: number;
  plays: number;
  // Its listens of each week from 4 weeks before the hook to its last
  curve: number[];
}

// The hooks of a month, "YYYY-MM", or of a year, "YYYY": the first ones, those
// of them that clicked late, and the comebacks
export interface HookStep {
  step: string;
  firsts: number;
  clickedLate: number;
  comebacks: number;
}

// The hooks that start in the period, the comebacks included
export interface HooksOfPeriod {
  hooks: number;
  comebacks: number;
  // The first hooks that came 60 days or more after the first listen
  clickedLate: number;
  averageWeeks: number | null;
  // The first hooks whose song was played again a year after, among those
  // whose year after is over
  yearLater: { kept: number; counted: number };
  // Each month of the period up to today, or each year past 24 months
  perStep: HookStep[];
  // The songs of the strongest, each once, and how many songs hooked
  songs: CountedList<HookedSong>;
}

export const habitsApi = {
  getListeningDays: (start: Date, end: Date) =>
    get<ListeningDays>("/spotify/habits/days", { start, end }),
  getTypicalWeek: (start: Date, end: Date) =>
    get<TypicalWeek>("/spotify/habits/week", { start, end }),
  getPartsOfDay: (start: Date, end: Date) =>
    get<PartOfDayListening[]>("/spotify/habits/parts_of_day", { start, end }),
  getPartOfDay: (
    start: Date,
    end: Date,
    part: PartOfDay,
    type: PartList,
    limit?: number,
  ) =>
    get<CountedList<PartSong | PartArtist>>(
      `/spotify/habits/parts_of_day/${part}/${type}`,
      { start, end, limit },
    ),
  getVariety: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<VarietyStep[]>("/spotify/habits/variety", { start, end, timeSplit }),
  getHooksOfPeriod: (start: Date, end: Date) =>
    get<HooksOfPeriod>("/spotify/habits/hooks", { start, end }),
};
