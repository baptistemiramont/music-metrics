import { Schema } from "mongoose";

import { SpotifyAlbum } from "./album";
import { SpotifyArtist } from "./artist";

export interface Track {
  album: string;
  artists: string[];
  disc_number: number;
  duration_ms: number;
  explicit: boolean;
  external_urls: any;
  href: string;
  id: string;
  is_local: boolean;
  name: string;
  preview_url: string | null;
  track_number: number;
  type: string;
  uri: string;
  // Normalized by isrcOf, on a single version of each song
  isrc?: string;
  // The version it was merged into, for a version that is not the primary one
  // of its song
  mergedInto?: string;
  // When it was last listened to, until Spotify gives its details: an import
  // stored it with what the export tells
  detailsAwaited?: Date;
  // The search did not give its awaited details: only its id can
  notFoundBySearch?: boolean;
}

export type SpotifyTrack = Omit<
  Track,
  | "artists"
  | "album"
  | "isrc"
  | "mergedInto"
  | "detailsAwaited"
  | "notFoundBySearch"
> & {
  artists: SpotifyArtist[];
  album: SpotifyAlbum;
  external_ids?: { isrc?: string };
};

export interface RecentlyPlayedTrack {
  played_at: string;
  track: SpotifyTrack;
}

export const TrackSchema = new Schema<Track>(
  {
    album: { type: String, index: true }, // Id of the album
    artists: { type: [String], index: true }, // Ids of artists
    disc_number: Number,
    duration_ms: Number,
    explicit: Boolean,
    external_urls: Object,
    href: String,
    id: { type: String, unique: true },
    is_local: Boolean,
    name: String,
    preview_url: String,
    track_number: Number,
    type: String,
    uri: String,
    isrc: String,
    mergedInto: { type: String, index: true },
    detailsAwaited: { type: Date, index: true, sparse: true },
    notFoundBySearch: Boolean,
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

// Two primary versions of the same song would count it twice. Only strings
// are indexed, so the many versions without an ISRC do not collide.
TrackSchema.index(
  { isrc: 1 },
  { unique: true, partialFilterExpression: { isrc: { $type: "string" } } },
);

TrackSchema.virtual("full_album", {
  ref: "Album",
  localField: "album",
  foreignField: "id",
  justOne: true,
});

TrackSchema.virtual("full_artists", {
  ref: "Artist",
  localField: "artists",
  foreignField: "id",
  justOne: false,
});
