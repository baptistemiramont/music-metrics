import {
  Album,
  AlbumStatsResponse,
  NeverListened,
  RankResponse,
  Timeline,
} from "@music-metrics/contract";
import { get } from "./http";

export const albumsApi = {
  getAlbums: (ids: string[]) => get<Album[]>(`/album/${ids.join(",")}`),
  getAlbumStats: (id: string) =>
    get<AlbumStatsResponse | NeverListened>(`/album/${id}/stats`),
  getAlbumRank: (id: string) => get<RankResponse>(`/album/${id}/rank`),
  getAlbumTimeline: (id: string) =>
    get<Timeline | NeverListened>(`/album/${id}/timeline`),
};
