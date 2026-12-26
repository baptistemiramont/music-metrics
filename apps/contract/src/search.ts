import type {
  AlbumWithFullArtist,
  Artist,
  TrackWithFullArtistAlbum,
} from "./items.ts";

export interface SearchResults {
  artists: Artist[];
  tracks: TrackWithFullArtistAlbum[];
  albums: AlbumWithFullArtist[];
}
