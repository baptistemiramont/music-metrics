// A date as JSON carries it, "2026-03-06T10:00:00.000Z". A day, a month or a
// step is a plain string, which no date can pass for.
export type Instant = `${number}-${number}-${number}T${string}Z`;

// How the statistics of a period are split
export const Timesplit = {
  all: "all",
  hour: "hour",
  day: "day",
  week: "week",
  month: "month",
  year: "year",
} as const;
export type Timesplit = (typeof Timesplit)[keyof typeof Timesplit];

// A step of a period, in the time zone of the statistics
export interface DateId {
  year: number;
  month?: number;
  week?: number;
  day?: number;
  hour?: number;
}

// A step of the statistics of a period, null for the whole period
export interface Step {
  _id: DateId | null;
}

// The listens of a stretch of time, and the time they last.
export interface Listened {
  listens: number;
  durationMs: number;
}

// The listens counted, and their time, as the tops count them.
export interface Counts {
  count: number;
  duration_ms: number;
}

// A list over a period: all its items counted, the first listed or all of
// them.
export interface CountedList<Item> {
  count: number;
  items: Item[];
}

// What the page of an item answers when the account never listened to it
export interface NeverListened {
  code: "NEVER_LISTENED";
}

// What the imports and the ISRC lookups wait for: the quota of Spotify, or
// the request budget of the instance
export const WAIT_REASONS = ["quota", "budget"] as const;
export type WaitReason = (typeof WAIT_REASONS)[number];
