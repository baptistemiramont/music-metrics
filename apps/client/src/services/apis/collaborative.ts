import {
  AffinityAlbum,
  AffinityArtist,
  AffinitySong,
  CollaborativeMode,
} from "@music-metrics/contract";
import { get } from "./http";

export const collaborativeApi = {
  collaborativeBestSongs: (
    ids: string[],
    start: Date,
    end: Date,
    mode: CollaborativeMode,
  ) =>
    get<AffinitySong[]>("/spotify/collaborative/top/songs", {
      otherIds: ids,
      start,
      end,
      mode,
    }),
  collaborativeBestAlbums: (
    ids: string[],
    start: Date,
    end: Date,
    mode: CollaborativeMode,
  ) =>
    get<AffinityAlbum[]>("/spotify/collaborative/top/albums", {
      otherIds: ids,
      start,
      end,
      mode,
    }),
  collaborativeBestArtists: (
    ids: string[],
    start: Date,
    end: Date,
    mode: CollaborativeMode,
  ) =>
    get<AffinityArtist[]>("/spotify/collaborative/top/artists", {
      otherIds: ids,
      start,
      end,
      mode,
    }),
};
