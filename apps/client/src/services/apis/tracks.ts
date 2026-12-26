import {
  NeverListened,
  RankResponse,
  SongTimelineResponse,
  Track,
  TrackStatsResponse,
} from "@music-metrics/contract";
import { get } from "./http";

export const tracksApi = {
  getTrackDetails: (ids: string[]) => get<Track[]>(`/track/${ids.join(",")}`),
  getTrackStats: (id: string) =>
    get<TrackStatsResponse | NeverListened>(`/track/${id}/stats`),
  getTrackRank: (id: string) => get<RankResponse>(`/track/${id}/rank`),
  getTrackTimeline: (id: string) =>
    get<SongTimelineResponse | NeverListened>(`/track/${id}/timeline`),
};
