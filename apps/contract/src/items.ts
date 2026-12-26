import type { Instant } from "./common.ts";

export interface SpotifyImage {
  url: string;
  height: number;
  width: number;
}

export interface Artist {
  _id: string;
  external_urls: unknown;
  genres: string[];
  href: string;
  id: string;
  images: SpotifyImage[];
  name: string;
  type: string;
  uri: string;
}

export interface Album {
  _id: string;
  album_type: string;
  artists: string[]; // Ids of artists
  copyrights: unknown[];
  external_urls: unknown;
  genres: string[];
  href: string;
  id: string;
  images: SpotifyImage[];
  name: string;
  release_date: string;
  release_date_precision: string;
  type: string;
  uri: string;
}

export interface Track {
  _id: string;
  album: string; // Id of the album
  artists: string[]; // Ids of artists
  disc_number: number;
  duration_ms: number;
  explicit: boolean;
  external_urls: unknown;
  href: string;
  id: string;
  is_local: boolean;
  name: string;
  preview_url: string | null;
  track_number: number;
  type: string;
  uri: string;
}

export type AlbumWithFullArtist = Album & { full_artists: Artist[] };
export type TrackWithAlbum = Omit<Track, "album"> & { album: Album };
export type TrackWithFullArtistAlbum = Track & {
  // Null when the album is not known
  full_album: Album | null;
  full_artists: Artist[];
};

// The items as the lists show them, with no more than a row needs
export type ShownArtist = Pick<
  Artist,
  "_id" | "id" | "name" | "images" | "genres"
>;
export type ShownAlbum = Pick<
  Album,
  "_id" | "id" | "name" | "artists" | "images"
>;
export type ShownTrack = Pick<
  Track,
  "_id" | "id" | "name" | "artists" | "album" | "duration_ms" | "is_local"
>;

// A song as the lists show it: its version, its album and its main artist.
export interface ShownSong {
  track: ShownTrack;
  album: ShownAlbum;
  artist: ShownArtist;
}

export interface TrackInfo {
  _id: string;
  owner: string;
  id: string;
  played_at: Instant;
  durationMs: number;
  albumId: string;
  primaryArtistId: string;
  artistIds: string[];
}

// A listen of the history, with the album it was played from
export type TrackInfoWithFullArtistAlbum = TrackInfo & {
  album?: Album;
  track: Track & { full_artists: Artist[] };
};

// The first and the last listen of an item, each with its song
export interface FirstLast<Listen = TrackInfo> {
  first: Listen;
  last: Listen;
}

// Where an item stands among all the items of its kind, best first, with its
// neighbours: index is the place of the item, windowStart the place of the
// first neighbour sent.
export interface RankWindow {
  index: number;
  windowStart: number;
}

export interface RankResponse extends RankWindow {
  results: { id: string; count: number }[];
}
