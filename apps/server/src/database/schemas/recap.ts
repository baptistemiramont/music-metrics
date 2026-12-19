import { Schema, Types } from "mongoose";

// The listens of a stretch of time, and the time they last.
export interface Listened {
  listens: number;
  durationMs: number;
}

// What the tops and the moments of a recap rank by: the listens or the time,
// as the account measured its statistics when the recap was generated.
export type RankedBy = "number" | "duration";

// What a recap counts over its recap year, or over the one before.
export interface RecapTotals extends Listened {
  songs: number;
  artists: number;
}

// An item of a top of the recap, with its rank in the recap year before,
// null when it was not ranked then.
export interface RecapTopItem {
  // The id of the song, album or artist, the name of a genre
  id: string;
  rank: number;
  previousRank: number | null;
  count: number;
  duration_ms: number;
  track?: unknown;
  album?: unknown;
  artist?: unknown;
}

// An item of the top 10 of the recap year before that left the top of the
// recap, with its rank then and its rank now, null when it was not listened
// to.
export interface RecapLeftItem {
  id: string;
  previousRank: number;
  rank: number | null;
  track?: unknown;
  album?: unknown;
  artist?: unknown;
}

// A song or an artist first heard in the recap year, and still played 30
// days after.
export interface RecapDiscovery {
  id: string;
  listens: number;
  // The day of the first listen, "YYYY-MM-DD" in the time zone of the
  // statistics
  firstListenedOn: string;
  track?: unknown;
  album?: unknown;
  artist?: unknown;
}

// A day as the time zone of the statistics reads it, "YYYY-MM-DD".
type Day = string;

export interface Recap {
  start: Date;
  end: Date;
  rankedBy: RankedBy;
  totals: RecapTotals & { newSongs: number; newArtists: number };
  // Null when nothing was played in the recap year before
  previous: RecapTotals | null;
  tops: {
    songs: RecapTopItem[];
    artists: RecapTopItem[];
    albums: RecapTopItem[];
    // The genres of the main artist of each listen, missing from a recap
    // generated before the genres were
    genres?: RecapTopItem[];
  };
  // The share of the listens whose main artist has a genre, missing as the
  // genres
  knownGenreShare?: number;
  // The 12 months of the recap year, from December
  months: ({ year: number; month: number } & Listened)[];
  busiestDay: ({ date: Day } & Listened) | null;
  // The most days in a row with a listen
  longestStreak: { days: number; start: Day; end: Day } | null;
  // The hour of the day listened the most, and its share of the listens or of
  // the time, as the recap ranks
  goldenHour: ({ hour: number; share: number } & Listened) | null;
  discoveries: { songs: RecapDiscovery[]; artists: RecapDiscovery[] };
  // The lists below are missing from a recap generated before they were,
  // until it is generated again
  leftTops?: {
    songs: RecapLeftItem[];
    artists: RecapLeftItem[];
    albums: RecapLeftItem[];
  };
  // The songs hooked, the artists dove into and the releases of the recap
  // year, as the discoveries list them
  hooks?: object[];
  deepDives?: object[];
  releases?: object[];
}

// A recap as it was generated: it counts the listens known then, until it is
// generated again.
export interface StoredRecap {
  owner: Types.ObjectId;
  year: number;
  generatedAt: Date;
  recap: Recap;
}

export const RecapSchema = new Schema<StoredRecap>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    year: { type: Number, required: true },
    generatedAt: { type: Date, required: true },
    recap: { type: Schema.Types.Mixed, required: true },
  },
  { minimize: false },
);

RecapSchema.index({ owner: 1, year: 1 }, { unique: true });
