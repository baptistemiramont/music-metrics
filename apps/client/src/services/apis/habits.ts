import { Album, Artist, Track } from "../types";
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

// A part of the day, from and to an hour, its listens and its songs and its
// artists the most listened to.
export interface PartOfDayListening extends Listened {
  part: PartOfDay;
  from: number;
  to: number;
  songs: (Counted & ShownSong)[];
  artists: (Counted & { artist: Artist })[];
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
  // The songs of the strongest, each once
  songs: HookedSong[];
}

export const habitsApi = {
  getListeningDays: (start: Date, end: Date) =>
    get<ListeningDays>("/spotify/habits/days", { start, end }),
  getPartsOfDay: (start: Date, end: Date) =>
    get<PartOfDayListening[]>("/spotify/habits/parts_of_day", { start, end }),
  getHooksOfPeriod: (start: Date, end: Date) =>
    get<HooksOfPeriod>("/spotify/habits/hooks", { start, end }),
};
