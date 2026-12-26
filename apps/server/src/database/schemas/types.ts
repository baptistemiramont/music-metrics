import { Types } from "mongoose";

import { Album } from "./album";
import { Artist } from "./artist";
import { Infos } from "./info";
import { Track } from "./track";

// Documents as an aggregation gives them, with the id of the database.
type Stored<T> = T & { _id: Types.ObjectId };

export type StoredTrack = Stored<Track>;
export type StoredAlbum = Stored<Album>;
export type StoredArtist = Stored<Artist>;
export type StoredListen = Stored<Infos>;

// What the light lookups give of them (queries/statsTools)
export type LightTrack = Pick<
  StoredTrack,
  "_id" | "id" | "name" | "artists" | "album" | "duration_ms" | "is_local"
>;
export type LightAlbum = Pick<
  StoredAlbum,
  "_id" | "id" | "name" | "artists" | "images"
>;
export type LightArtist = Pick<
  StoredArtist,
  "_id" | "id" | "name" | "images" | "genres"
>;

// A song with its album and its main artist, by the light lookups
export interface LightSong {
  track: LightTrack;
  album: LightAlbum;
  artist: LightArtist;
}

// A song with its whole album in place of its id
export type TrackWithAlbum = Omit<StoredTrack, "album"> & {
  album: StoredAlbum;
};

// The first and the last listen of an item, each with its song
export interface FirstLastListen<T> {
  first: StoredListen & { track: T };
  last: StoredListen & { track: T };
}

// A listen as the lists of listens show it, with the album it was played
// from, missing when it is gone with the one of its song
export type ShownListen = StoredListen & {
  album?: StoredAlbum;
  track: StoredTrack & { full_artists: StoredArtist[] };
};
