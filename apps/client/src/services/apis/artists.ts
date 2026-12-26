import {
  Artist,
  ArtistAlbum,
  ArtistSong,
  ArtistStatsResponse,
  ArtistTimelineResponse,
  CountedList,
  NeverListened,
  RankResponse,
} from "@music-metrics/contract";
import { get, post } from "./http";

export const artistsApi = {
  getArtists: (ids: string[]) => get<Artist[]>(`/artist/${ids.join(",")}`),
  getArtistStats: (id: string) =>
    get<ArtistStatsResponse | NeverListened>(`/artist/${id}/stats`),
  getArtistTimeline: (id: string) =>
    get<ArtistTimelineResponse | NeverListened>(`/artist/${id}/timeline`),
  getArtistRank: (id: string) => get<RankResponse>(`/artist/${id}/rank`),
  getArtistSongs: (id: string, limit?: number) =>
    get<CountedList<ArtistSong>>(`/artist/${id}/songs`, { limit }),
  getArtistAlbums: (id: string, limit?: number) =>
    get<CountedList<ArtistAlbum>>(`/artist/${id}/albums`, { limit }),
  blacklistArtist: (artistId: string) => post(`/artist/blacklist/${artistId}`),
  unblacklistArtist: (artistId: string) =>
    post(`/artist/unblacklist/${artistId}`),
  linkLocalArtist: (artistId: string, toArtistId: string) =>
    post(`/artist/link/${artistId}/${toArtistId}`),
  unlinkLocalArtist: (artistId: string) => post(`/artist/unlink/${artistId}`),
  getLinkedLocalArtists: (artistId: string) =>
    get<Artist[]>(`/artist/${artistId}/linked`),
};
