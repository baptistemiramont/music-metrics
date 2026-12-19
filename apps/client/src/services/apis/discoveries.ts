import { Album, Artist } from "../types";
import { HookedSong, ShownSong } from "./habits";
import { get } from "./http";
import { Listened } from "./recap";

// A list over a period: all its items counted, the first listed or all of
// them.
export interface CountedList<Item> {
  count: number;
  items: Item[];
}

// A song first heard in the period, on a day of the time zone of the
// statistics.
export interface NewSong extends Listened, ShownSong {
  id: string;
  firstListenedOn: string;
  // By an artist credited before the period
  byKnownArtist: boolean;
}

export interface NewSongs extends CountedList<NewSong> {
  byKnownArtists: number;
  // The listening of all the new songs, and all the listening of the period
  listened: Listened;
  periodListened: Listened;
}

// An artist first credited in the period.
export interface NewArtist extends Listened {
  id: string;
  firstListenedOn: string;
  artist: Artist;
}

// An artist back in the period, with its listening from its first return in
// it: the day of that return and the day of the listen before.
export interface ArtistReturn extends Listened {
  id: string;
  returns: number;
  backOn: string;
  lastHeardOn: string;
  artist: Artist;
}

export interface Returns extends CountedList<ArtistReturn> {
  // Those of all the artists, who can return more than once
  returns: number;
}

// An album or a single out in the period and listened in it. Its release
// date is the one Spotify gives, to the day, the month or the year
// ("2026-03-06", "2026-03", "2026"). Its release delay counts the days to its
// first listen, null when they are not known.
export interface Release extends Listened {
  id: string;
  released: string;
  delay: number | null;
  album: Album;
  artist: Artist;
}

// A song first heard in the period, out years before: the years from its
// release year to the year of its first listen.
export interface LateDiscovery extends Listened, ShownSong {
  id: string;
  releaseYear: number;
  yearsLater: number;
  firstListenedOn: string;
}

const list =
  <L>(path: string) =>
  (start: Date, end: Date, limit?: number) =>
    get<L>(`/spotify/discoveries/${path}`, { start, end, limit });

export const discoveriesApi = {
  getNewSongs: list<NewSongs>("songs"),
  getNewArtists: list<CountedList<NewArtist>>("artists"),
  getReturns: list<Returns>("returns"),
  getHookedSongs: list<CountedList<HookedSong>>("hooked"),
  getReleases: list<CountedList<Release>>("releases"),
  getLateDiscoveries: list<CountedList<LateDiscovery>>("late"),
};
