import { RankResponse } from "../rank";
import {
  Album,
  Artist,
  DateId,
  Track,
  TrackInfo,
  TrackWithAlbum,
} from "../types";
import { Timeline } from "./artists";
import { get } from "./http";

export type AlbumStatsResponse = {
  album: Album;
  artists: Artist[];
  // Each song counts all its listens, and those played from the album apart
  tracks: { track: Track; count: number; fromAlbum: number }[];
  bestPeriod: { _id: DateId; count: number; total: number }[];
  firstLast: {
    first: TrackInfo & { track: TrackWithAlbum };
    last: TrackInfo & { track: TrackWithAlbum };
  };
  recentHistory: TrackInfo[];
  total: { count: number };
};

export const albumsApi = {
  getAlbums: (ids: string[]) => get<Album[]>(`/album/${ids.join(",")}`),
  getAlbumStats: (id: string) =>
    get<AlbumStatsResponse | { code: "NEVER_LISTENED" }>(`/album/${id}/stats`),
  getAlbumRank: (id: string) => get<RankResponse>(`/album/${id}/rank`),
  getAlbumTimeline: (id: string) =>
    get<Timeline | { code: "NEVER_LISTENED" }>(`/album/${id}/timeline`),
};
