import type { Counts, Listened, Step } from "./common.ts";
import type { Artist, ShownAlbum, ShownArtist, ShownSong } from "./items.ts";

// The listens of the songs that first came out in a year.
export interface ReleaseYear extends Counts {
  year: number;
}

// The release years of the listens of a step of the period, the songs
// without a known release year left out.
export interface ReleaseYears extends Step {
  years: ReleaseYear[];
}

// A genre of the period, with its rank, its listens and its artists the most
// listened to.
export interface Genre extends Counts {
  genre: string;
  rank: number;
  artists: (Counts & { artist: Pick<Artist, "id" | "name" | "images"> })[];
}

// The best genres of the period, beside all its listens and the ones whose
// main artist has a genre, and how many genres it has.
export interface Genres {
  listened: Counts;
  known: Counts;
  count: number;
  genres: Genre[];
}

// The step of the artist shares, by the length of the period: few enough
// columns to read, with enough listens in each
export type SharesStep = "day" | "week" | "month" | "year";

// An artist of a step and its listening there
export interface SharedArtist extends Listened {
  id: string;
  artist: ShownArtist;
}

// A step of the period with a listen, from its first day, "YYYY-MM-DD", its
// listening and its main artists the most listened to
export interface SharesOfStep extends Listened {
  start: string;
  artists: SharedArtist[];
}

// The artist shares of the period, without any step when it is too short
export interface ArtistShares {
  step: SharesStep | null;
  steps: SharesOfStep[];
}

// What a release year opened lists
export type ReleaseYearList = "songs" | "albums";

export type YearSong = Listened & ShownSong & { id: string };
export type YearAlbum = Listened & {
  id: string;
  album: ShownAlbum;
  artist: ShownArtist;
};
