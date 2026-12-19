import { Album, Artist, DateId, Timesplit } from "../types";
import type { CountedList } from "./discoveries";
import type { ShownSong } from "./habits";
import { get } from "./http";
import type { Listened } from "./recap";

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

// The step of the artist shares, by the length of the period
export type SharesStep = "day" | "week" | "month" | "year";

// An artist of a step and its listening there
export interface SharedArtist extends Listened {
  id: string;
  artist: Artist;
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
export type YearAlbum = Listened & { id: string; album: Album; artist: Artist };

export const tasteApi = {
  getGenres: (start: Date, end: Date, limit?: number) =>
    get<Genres>("/spotify/taste/genres", { start, end, limit }),
  getArtistShares: (start: Date, end: Date) =>
    get<ArtistShares>("/spotify/taste/artist_shares", { start, end }),
  getReleaseYearList: (
    start: Date,
    end: Date,
    year: string,
    type: ReleaseYearList,
    limit?: number,
  ) =>
    get<CountedList<YearSong | YearAlbum>>(
      `/spotify/taste/release_years/${year}/${type}`,
      { start, end, limit },
    ),
  getReleaseYearsPer: (start: Date, end: Date, timeSplit: Timesplit) =>
    get<ReleaseYears[]>("/spotify/taste/release_years_per", {
      start,
      end,
      timeSplit,
    }),
};
