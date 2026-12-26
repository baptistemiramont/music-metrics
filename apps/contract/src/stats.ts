import type { Counts, Step } from "./common.ts";
import type { Artist, ShownSong, TrackWithAlbum } from "./items.ts";

export interface MostListenedSongs extends Step {
  tracks: TrackWithAlbum[];
  counts: number[];
}

export interface MostListenedArtists extends Step {
  artists: Artist[];
  counts: number[];
}

export interface SongsPer extends Step {
  count: number;
  differents: number;
}

export interface TimePer extends Step {
  count: number;
}

// The listens by how many artists they credit, 5 at most
export interface FeatRatio extends Step {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
  average: number;
  count: number;
  totalPeople: number;
}

export interface AlbumDateRatio extends Step {
  count: number;
  totalYear: number;
}

export interface DifferentArtistsPer extends Step {
  artists: Artist[];
  counts: number[];
  differents: number;
}

export interface TimeOfHour {
  // The hour of the day
  _id: number;
  count: number;
}

// What an item of a top is measured by: its listens and its time, and those
// of the number one of the top, the item ranked first
export interface Measured extends Counts {
  first_count: number;
  first_duration_ms: number;
}

// The measures of an item of a top, with the listens and the time of the
// period it takes its share of
export interface TopItemMeasures extends Measured {
  total_count: number;
  total_duration_ms: number;
}

// An item of a top, a song, an artist or an album, with the song, the album
// and the artist its row names
export interface TopItem extends TopItemMeasures, ShownSong {
  _id: string;
  rank: number;
  // How many different songs its listens went to
  differents: number;
}

// The items the most listened to at an hour of the day, in the order of
// items, and their details by id
export interface BestOfHour<Item> {
  hour: number;
  total: number;
  items: { itemId: string; total: number }[];
  full_items: Record<string, Item>;
}
