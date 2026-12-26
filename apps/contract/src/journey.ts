import type { Listened } from "./common.ts";
import type { ShownArtist, ShownSong } from "./items.ts";
import type { Era } from "./timeline.ts";

// The whole history as the music journey tells it. Months are "YYYY-MM" and
// days "YYYY-MM-DD", of the time zone of the statistics.

export interface ArtistEra extends Era {
  artist: ShownArtist;
  // Its song most played in the era
  song: (ShownSong & { id: string }) | null;
}

export interface GenreEra extends Era {
  genre: string;
  // Its artists most listened to in the era
  artists: ShownArtist[];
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

// What a list of the journey holds
export const JOURNEY_ITEMS = ["songs", "artists"] as const;
export type JourneyItems = (typeof JOURNEY_ITEMS)[number];

// How long a favorite was not played to be forgotten
export const QUIET_FOR = ["3m", "6m", "1y"] as const;
export type QuietFor = (typeof QUIET_FOR)[number];

type Shown<Items extends JourneyItems> = Items extends "songs"
  ? ShownSong
  : { artist: ShownArtist };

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
  artist: ShownArtist;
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
