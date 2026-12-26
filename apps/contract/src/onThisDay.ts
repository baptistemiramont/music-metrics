import type { Listened } from "./common.ts";
import type { ShownSong } from "./items.ts";

// Today's date in an earlier year with a listen on it: the listening of that
// day, and its song listened the most. Days are "YYYY-MM-DD" of the time zone
// of the statistics.
export interface YearOnThisDay extends Listened {
  day: string;
  song: ShownSong & Listened & { id: string };
}

export interface OnThisDay {
  today: string;
  timezone: string;
  // The latest year first
  years: YearOnThisDay[];
}
