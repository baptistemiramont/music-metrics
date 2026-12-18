import { RankResponse } from "../rank";
import { Album, Artist, DateId, Track, TrackInfo } from "../types";
import { get } from "./http";

export type TrackStatsResponse = {
  track: Track;
  artist: Artist;
  album: Album;
  bestPeriod: { _id: DateId; count: number; total: number }[];
  firstLast: { first: TrackInfo; last: TrackInfo };
  // The latest listens, each with the album it was played from
  recentHistory: (TrackInfo & { album: Album })[];
  // The albums the song was played from, with its listens from each, the most
  // listened first
  listenedAlbums: { count: number; album: Album }[];
  total: { count: number };
};

export const tracksApi = {
  getTrackDetails: (ids: string[]) => get<Track[]>(`/track/${ids.join(",")}`),
  getTrackStats: (id: string) =>
    get<TrackStatsResponse | { code: "NEVER_LISTENED" }>(`/track/${id}/stats`),
  getTrackRank: (id: string) => get<RankResponse>(`/track/${id}/rank`),
};
