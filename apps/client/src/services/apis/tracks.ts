import { RankResponse } from "../rank";
import { Album, Artist, DateId, Track, TrackInfo } from "../types";
import { get } from "./http";

export type TrackStatsResponse = {
  track: Track;
  artist: Artist;
  album: Album;
  bestPeriod: { _id: DateId; count: number; total: number }[];
  firstLast: { first: TrackInfo; last: TrackInfo };
  recentHistory: TrackInfo[];
  total: { count: number };
};

export const tracksApi = {
  getTrackDetails: (ids: string[]) => get<Track[]>(`/track/${ids.join(",")}`),
  getTrackStats: (id: string) =>
    get<TrackStatsResponse | { code: "NEVER_LISTENED" }>(`/track/${id}/stats`),
  getTrackRank: (id: string) => get<RankResponse>(`/track/${id}/rank`),
};
