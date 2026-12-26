import { SpotifyImage } from "@music-metrics/contract";
import { Schema } from "mongoose";

import { Artist } from "./artist";
import { Track } from "./track";

// A version on the tracklist of an album, with the ISRC that names its song.
export interface TracklistVersion {
  id: string;
  isrc?: string;
}

export interface Album {
  album_type: string;
  artists: string[];
  copyrights: any[];
  external_urls: any;
  genres: string[];
  href: string;
  id: string;
  images: SpotifyImage[];
  name: string;
  release_date: string;
  release_date_precision: string;
  type: string;
  uri: string;
  // Missing until Spotify listed it
  tracklist?: TracklistVersion[];
}

export type SpotifyAlbum = Omit<Album, "artists"> & {
  artists: Artist[];
  tracks: Track[];
};

export const AlbumSchema = new Schema<Album>(
  {
    album_type: String,
    artists: { type: [String], index: true },
    copyrights: [Object],
    external_urls: Object,
    genres: [String],
    href: String,
    id: { type: String, unique: true },
    images: [Object],
    name: String,
    release_date: String,
    release_date_precision: String,
    type: String,
    uri: String,
    tracklist: {
      type: [{ _id: false, id: String, isrc: String }],
      default: undefined,
    },
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

AlbumSchema.virtual("full_artists", {
  ref: "Artist",
  localField: "artists",
  foreignField: "id",
  justOne: false,
});
