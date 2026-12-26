import type {
  Album,
  Artist,
  FirstLast,
  TrackInfo,
  TrackWithAlbum,
} from "./items.ts";
import type { Era, Stretch, Timeline, Weeks } from "./timeline.ts";

export type ArtistStatsResponse = {
  artist: Artist;
  // Missing when the album of the first or the last song is not known
  firstLast?: FirstLast<TrackInfo & { track: TrackWithAlbum }>;
  /** Every listen the artist is credited on, of which the featured ones */
  total: { count: number; featured: number; differents: number };
};

export type DeepDive = Stretch;
export type ArtistWeeks = Weeks & { dives: DeepDive[] };
export type ArtistTimelineResponse = Timeline & {
  eras: Era[];
  weeks: ArtistWeeks | null;
};

// A song or an album of an artist, and its listens
type ArtistItem<Item> = Item & { _id: string; listens: number };
export type ArtistSong = ArtistItem<{ track: TrackWithAlbum }>;
export type ArtistAlbum = ArtistItem<{ album: Album }>;
