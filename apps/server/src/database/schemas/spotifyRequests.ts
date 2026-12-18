import { Schema } from "mongoose";

import {
  REQUEST_SOURCES,
  RequestSource,
  SentOutcome,
} from "../../tools/apis/requestSource";

// Kept as long as the settings show them, and a day more
const KEPT_FOR = "8d";

// The requests sent Spotify in a minute, by source, for the whole instance
export interface SpotifyRequestMinute {
  minute: Date;
  sources: Partial<Record<RequestSource, number>>;
}

export const SpotifyRequestMinuteSchema = new Schema<SpotifyRequestMinute>({
  minute: { type: Date, required: true, unique: true, expires: KEPT_FOR },
  sources: { type: Schema.Types.Mixed, default: {} },
});

// A rate limit or a quota a request met. The rate limits of a source on an
// endpoint that follow each other closely are one, which counts them.
export interface SpotifyLimit {
  kind: Extract<SentOutcome, "rateLimited" | "quota">;
  source: RequestSource;
  endpoint: string;
  at: Date;
  lastAt: Date;
  count: number;
  // The wait Spotify asked for the last time
  retryAfterMs?: number;
  // When the quota is lifted
  until?: Date;
}

export const SpotifyLimitSchema = new Schema<SpotifyLimit>({
  kind: { type: String, enum: ["rateLimited", "quota"], required: true },
  source: { type: String, enum: REQUEST_SOURCES, required: true },
  endpoint: { type: String, required: true },
  at: { type: Date, required: true },
  lastAt: { type: Date, required: true, index: true, expires: KEPT_FOR },
  count: { type: Number, default: 1 },
  retryAfterMs: Number,
  until: Date,
});
