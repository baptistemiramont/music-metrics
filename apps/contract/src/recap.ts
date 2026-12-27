import type { Instant, Listened } from "./common.ts";
import type { DiveOfPeriod, Release } from "./discoveries.ts";
import type { HookedSong } from "./habits.ts";
import type { ShownAlbum, ShownArtist, ShownTrack } from "./items.ts";
import type { SpokenKind, SpokenTitle } from "./spoken.ts";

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
  track?: ShownTrack;
  album?: ShownAlbum;
  artist?: ShownArtist;
}

// An item of the top 10 of the recap year before that left the top of the
// recap, with its rank then and its rank now, null when it was not listened
// to.
export interface RecapLeftItem {
  id: string;
  previousRank: number;
  rank: number | null;
  track?: ShownTrack;
  album?: ShownAlbum;
  artist?: ShownArtist;
}

// A song or an artist first heard in the recap year, still played 30 days
// after.
export interface RecapDiscovery {
  id: string;
  listens: number;
  // The day of the first listen, as busiestDay
  firstListenedOn: string;
  track?: ShownTrack;
  album?: ShownAlbum;
  artist?: ShownArtist;
}

// The podcasts, or the audiobooks, of the recap year, apart from its listens:
// the time and the episodes or chapters of all of them, and the longest played.
export interface RecapSpoken {
  durationMs: number;
  parts: number;
  top: SpokenTitle[];
}

export interface Recap {
  start: Instant;
  end: Instant;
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
  // Days as "YYYY-MM-DD", in the time zone of the statistics
  busiestDay: ({ date: string } & Listened) | null;
  // The most days in a row with a listen
  longestStreak: { days: number; start: string; end: string } | null;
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
  hooks?: HookedSong[];
  deepDives?: DiveOfPeriod[];
  releases?: Release[];
  spoken?: Record<SpokenKind, RecapSpoken>;
}

// The recap years whose recap can be read, the latest first, and the recap
// asked for. None when no recap is open yet, with the recap year under way,
// whose recap opens at its end.
export type RecapAnswer =
  | { years: number[]; underWay: number; recap: null }
  | { years: number[]; year: number; generatedAt: Instant; recap: Recap };
