import {
  SPOKEN_KINDS,
  SpokenKind,
  SpotifyImage,
} from "@music-metrics/contract";
import { Schema, Types } from "mongoose";

// A play of an episode of a podcast or of a chapter of an audiobook, under the
// names of its export. Apart from the listens, which are of songs.
export interface SpokenPlay {
  owner: Types.ObjectId;
  kind: SpokenKind;
  // The podcast or the audiobook
  title: string;
  // The episode or the chapter
  part: string;
  // When it ended, known to the minute alone from the account data
  playedAt: Date;
  playedMs: number;
}

export const SpokenPlaySchema = new Schema<SpokenPlay>({
  owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
  kind: { type: String, enum: SPOKEN_KINDS, required: true },
  title: { type: String, required: true },
  part: { type: String, required: true },
  playedAt: { type: Date, required: true },
  playedMs: { type: Number, required: true },
});

SpokenPlaySchema.index({ owner: 1, kind: 1, playedAt: 1 });

// The cover of a podcast or of an audiobook, shared by the accounts.
export interface SpokenTitle {
  kind: SpokenKind;
  name: string;
  // What Spotify is asked its cover by: one of its episodes for a podcast,
  // whose own id no export gives, its own id for an audiobook
  spotifyId: string;
  images: SpotifyImage[];
  // Spotify is still to be asked for its cover
  coverAwaited?: boolean;
  // When to ask again, once Spotify failed to give it
  coverPostponedTo?: Date;
}

export const SpokenTitleSchema = new Schema<SpokenTitle>({
  kind: { type: String, enum: SPOKEN_KINDS, required: true },
  name: { type: String, required: true },
  spotifyId: { type: String, required: true },
  images: [Object],
  coverAwaited: { type: Boolean, required: false },
  coverPostponedTo: { type: Date, required: false },
});

SpokenTitleSchema.index({ kind: 1, name: 1 }, { unique: true });
