import type { Instant } from "./common.ts";
import type { SpotifyImage } from "./items.ts";

// What is listened to on Spotify but is no song, each kind on its own page
export const SPOKEN_KINDS = ["podcast", "audiobook"] as const;
export type SpokenKind = (typeof SPOKEN_KINDS)[number];

// The podcasts, or the audiobooks, of a period
export interface SpokenSummary {
  durationMs: number;
  // How many podcasts or audiobooks, and how many of their episodes or chapters
  titles: number;
  parts: number;
  // The last play of the whole history, as only the imports bring them. Null
  // without any.
  lastPlayedAt: Instant | null;
}

// A podcast or an audiobook, with what the account played of it in a period
export interface SpokenTitle {
  name: string;
  images: SpotifyImage[];
  durationMs: number;
  parts: number;
}

// A play of an episode or of a chapter, at the time it ended
export interface SpokenPlay {
  _id: string;
  title: string;
  part: string;
  images: SpotifyImage[];
  playedAt: Instant;
  playedMs: number;
}
