import type { Album, Artist, FirstLast, Track, TrackInfo } from "./items.ts";

export type AlbumStatsResponse = {
  album: Album;
  artists: Artist[];
  // Each song counts all its listens, and those played from the album apart
  tracks: { track: Track; count: number; fromAlbum: number }[];
  // Missing when the account never listened to it
  firstLast?: FirstLast<TrackInfo & { track: Track }>;
};
