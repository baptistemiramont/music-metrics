import { SpotifyImage } from "@music-metrics/contract";
import { Schema } from "mongoose";

export interface Artist {
  external_urls: any;
  // Its genres, the ones of MusicBrainz, or Spotify's when MusicBrainz has none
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
  // When it was last listened to, for the incomplete ones to be completed the
  // latest first
  detailsAwaited?: Date;
  // The Spotify artist a user linked this local one to: its files count for
  // that artist.
  linkedTo?: string;
  // The genres Spotify gave, kept apart once MusicBrainz was asked
  spotifyGenres?: string[];
  // The genres MusicBrainz gave when it was last asked, maybe none
  musicBrainzGenres?: string[];
  genresLookedUpAt?: Date;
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
    incomplete: { type: Boolean, index: true, sparse: true },
    detailsAwaited: Date,
    linkedTo: { type: String, index: true },
    spotifyGenres: { type: [String], default: undefined },
    musicBrainzGenres: { type: [String], default: undefined },
    genresLookedUpAt: Date,
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } },
);
