import { Schema } from "mongoose";

import { SpotifyImage } from "./types";

export interface Artist {
  external_urls: any;
  genres: string[];
  href: string;
  id: string;
  images: SpotifyImage[];
  name: string;
  type: string;
  uri: string;
  // Stored from a track while the Spotify quota was exceeded: no images nor
  // genres yet.
  incomplete?: boolean;
  // The Spotify artist a user linked this local one to: its files count for
  // that artist.
  linkedTo?: string;
}
export type SpotifyArtist = Artist;

export const ArtistSchema = new Schema<Artist>(
  {
    external_urls: Object,
    genres: [String],
    href: String,
    id: { type: String, unique: true },
    images: [Object],
    name: String,
    type: String,
    uri: String,
    incomplete: Boolean,
    linkedTo: { type: String, index: true },
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } },
);
