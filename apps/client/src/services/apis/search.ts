import {
  AlbumWithFullArtist,
  Artist,
  TrackWithFullArtistAlbum,
} from "../types";
import { get } from "./http";

export const searchApi = {
  search: (str: string) =>
    get<{
      artists: Artist[];
      tracks: TrackWithFullArtistAlbum[];
      albums: AlbumWithFullArtist[];
    }>(`/search/${str}`),
};
