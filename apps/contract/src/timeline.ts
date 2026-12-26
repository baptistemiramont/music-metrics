// How an artist, a song or an album was listened to over its whole history, as
// their pages show it.

// The plays and the time listened of a month, an ISO weekday (1 is Monday) or
// an hour, in the stats timezone
export type TimelineCount<Id> = { _id: Id; plays: number; durationMs: number };
export type TimelineCounts = {
  months: TimelineCount<{ year: number; month: number }>[];
  weekdays: TimelineCount<number>[];
  hours: TimelineCount<number>[];
};
// From and to: "YYYY-MM", both included. plays: the artist's during the era,
// total: all plays.
export type Era = { from: string; to: string; plays: number; total: number };
// The deep dive of an artist or the hook of a song. start: "YYYY-MM-DD", its
// first day with plays.
export type Stretch = {
  kind: "first" | "comeback" | "again";
  start: string;
  weeks: number;
  plays: number;
  ongoing: boolean;
};
// Weeks start on the first day of the account. firstWeek: "YYYY-MM-DD", the
// first day of the week of the first play. weeks: the plays of each week from it to this one.
export type Weeks = { firstWeek: string; weeks: number[] };
export type Timeline = TimelineCounts & {
  // All the listening between the first and the last listen of the item
  overall: TimelineCounts;
  // "YYYY-MM-DD" in the stats timezone, the day the months and weeks run to
  today: string;
  weeks: Weeks | null;
};
