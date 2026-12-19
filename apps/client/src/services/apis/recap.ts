import { Album, Artist, Track } from "../types";
import { DiveOfPeriod, Release } from "./discoveries";
import { HookedSong } from "./habits";
import { get, post } from "./http";

// The listens of a stretch of time, and the time they last.
export interface Listened {
  listens: number;
  durationMs: number;
}

// What the tops and the moments of a recap rank by: the listens or the time,
// as the account measured its statistics when the recap was generated.
export type RankedBy = "number" | "duration";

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
  track?: Track;
  album?: Album;
  artist?: Artist;
}

// An item of the top 10 of the recap year before that left the top of the
// recap, with its rank then and its rank now, null when it was not listened
// to.
export interface RecapLeftItem {
  id: string;
  previousRank: number;
  rank: number | null;
  track?: Track;
  album?: Album;
  artist?: Artist;
}

// A song or an artist first heard in the recap year, still played 30 days
// after.
export interface RecapDiscovery {
  id: string;
  listens: number;
  // The day of the first listen, as busiestDay
  firstListenedOn: string;
  track?: Track;
  album?: Album;
  artist?: Artist;
}

export interface Recap {
  start: string;
  end: string;
  rankedBy: RankedBy;
  totals: RecapTotals & { newSongs: number; newArtists: number };
  // Null when nothing was played in the recap year before
  previous: RecapTotals | null;
  tops: {
    songs: RecapTopItem[];
    artists: RecapTopItem[];
    albums: RecapTopItem[];
    // The genres of the main artist of each listen, missing from a recap
    // counted before the genres were
    genres?: RecapTopItem[];
  };
  // The share of the listens whose main artist has a genre
  knownGenreShare?: number;
  // The 12 months of the recap year, from December
  months: ({ year: number; month: number } & Listened)[];
  // Days as "YYYY-MM-DD", in the time zone of the statistics
  busiestDay: ({ date: string } & Listened) | null;
  longestStreak: { days: number; start: string; end: string } | null;
  // Its share of the listens or of the time, as the recap ranks
  goldenHour: ({ hour: number; share: number } & Listened) | null;
  discoveries: { songs: RecapDiscovery[]; artists: RecapDiscovery[] };
  // The lists below are missing from a recap counted before they were
  leftTops?: {
    songs: RecapLeftItem[];
    artists: RecapLeftItem[];
    albums: RecapLeftItem[];
  };
  hooks?: HookedSong[];
  deepDives?: DiveOfPeriod[];
  releases?: Release[];
}

// The recap years whose recap can be read, the latest first, and the recap
// asked for. None when no recap is open yet, with the recap year under way,
// whose recap opens at its end.
export type RecapAnswer =
  | { years: number[]; underWay: number; recap: null }
  | { years: number[]; year: number; generatedAt: string; recap: Recap };

export const recapApi = {
  getRecap: (year: number | undefined) =>
    get<RecapAnswer>("/spotify/recap", year === undefined ? {} : { year }),
  generateRecap: (year: number) =>
    post<RecapAnswer>(`/spotify/recap/${year}/generate`),
};
