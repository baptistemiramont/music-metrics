import { Artist, DateId, Timesplit } from "../types";
import { get } from "./http";

// The listens counted, and their time, as the tops count them.
export interface Counts {
  count: number;
  duration_ms: number;
}

// The listens of the songs that first came out in a year.
export interface ReleaseYear extends Counts {
  year: number;
}

// The release years of the listens of a step of the period, the songs
// without a known release year left out.
export interface ReleaseYears {
  _id: DateId | null;
  years: ReleaseYear[];
}

// A genre of the period, with its rank, its listens and its artists the most
// listened to.
export interface Genre extends Counts {
  genre: string;
  rank: number;
  artists: (Counts & { artist: Artist })[];
}

// The best genres of the period, beside all its listens and the ones whose
// main artist has a genre, and how many genres it has.
export interface Genres {
  listened: Counts;
  known: Counts;
  count: number;
  genres: Genre[];
}

export const tasteApi = {
  getGenres: (start: Date, end: Date, limit?: number) =>
    get<Genres>("/spotify/taste/genres", { start, end, limit }),
  getReleaseYearsPer: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<ReleaseYears[]>("/spotify/taste/release_years_per", {
      start,
      end,
      timeSplit,
    }),
};
