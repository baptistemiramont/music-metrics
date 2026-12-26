import type { DateId } from "./common.ts";
import type { Album, Artist, FirstLast, Track, TrackInfo } from "./items.ts";
import type { Stretch, Timeline, Weeks } from "./timeline.ts";

export type TrackStatsResponse = {
  track: Track;
  artist: Artist;
  album: Album;
  bestPeriod: { _id: DateId; count: number; total: number }[];
  firstLast: FirstLast;
  // The latest listens, each with the album it was played from
  recentHistory: (TrackInfo & { album: Album })[];
  // The albums the song was played from, with its listens from each, the most
  // listened first
  listenedAlbums: { count: number; album: Album }[];
  total: { count: number };
};

export type Hook = Stretch;
export type SongTimelineResponse = Timeline & {
  weeks: (Weeks & { hooks: Hook[] }) | null;
};
