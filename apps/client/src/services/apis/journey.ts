import { Artist } from "../types";
import { Era } from "./artists";
import { CountedList } from "./discoveries";
import { ShownSong } from "./habits";
import { get } from "./http";
import { Listened } from "./recap";

// The whole history as the music journey tells it. Months are "YYYY-MM" and
// days "YYYY-MM-DD", of the time zone of the statistics.

export interface ArtistEra extends Era {
  artist: Artist;
  // Its song most played in the era
  song: (ShownSong & { id: string }) | null;
}

export interface GenreEra extends Era {
  genre: string;
  // Its artists most listened to in the era
  artists: Artist[];
}

// The eras in time order, between the first and the last month with a
// listen, null without any, and the day of now, which tells the eras going
// on.
export interface Eras {
  today: string;
  first: string | null;
  last: string | null;
  artists: ArtistEra[];
  genres: GenreEra[];
}

export type JourneyItems = "songs" | "artists";

// How long a favorite was not played to be forgotten
export type QuietFor = "3m" | "6m" | "1y";

type Shown<Items extends JourneyItems> = Items extends "songs"
  ? ShownSong
  : { artist: Artist };

// A song or an artist once often played, and not for a while.
export type ForgottenFavorite<Items extends JourneyItems> = Listened &
  Shown<Items> & {
    id: string;
    lastHeardOn: string;
    // The month of its most listens
    mostIn: string;
  };

// A song or an artist played in many different months, since a month.
export type AlwaysThere<Items extends JourneyItems> = Listened &
  Shown<Items> & { id: string; months: number; since: string };

// An artist whose releases were heard soon after they came out: how many,
// the median days to their first listen, how many on the day.
export interface FastArtist {
  id: string;
  releases: number;
  medianDays: number;
  dayOne: number;
  artist: Artist;
}

// The strongest first hooks of a year.
export interface YearHooks {
  year: number;
  hooks: (ShownSong & {
    id: string;
    start: string;
    weeks: number;
    plays: number;
    curve: number[];
  })[];
}

export const journeyApi = {
  getEras: () => get<Eras>("/spotify/journey/eras"),
  getForgottenSongs: (since: QuietFor, limit?: number) =>
    get<CountedList<ForgottenFavorite<"songs">>>(
      "/spotify/journey/forgotten/songs",
      { since, limit },
    ),
  getForgottenArtists: (since: QuietFor, limit?: number) =>
    get<CountedList<ForgottenFavorite<"artists">>>(
      "/spotify/journey/forgotten/artists",
      { since, limit },
    ),
  getSongsAlwaysThere: (limit?: number) =>
    get<CountedList<AlwaysThere<"songs">>>(
      "/spotify/journey/always-there/songs",
      { limit },
    ),
  getArtistsAlwaysThere: (limit?: number) =>
    get<CountedList<AlwaysThere<"artists">>>(
      "/spotify/journey/always-there/artists",
      { limit },
    ),
  getFastestArtists: (limit?: number) =>
    get<CountedList<FastArtist>>("/spotify/journey/fastest", { limit }),
  getHooksPerYear: () => get<YearHooks[]>("/spotify/journey/hooks"),
};
