import type { Track, TrackInfo } from "./items.ts";

// Listens in a row, none far from the one before
export interface ListeningSession {
  sessionLength: number;
  full_tracks: Record<string, Track>;
  distanceToLast: { distance: { subtract: number; info: TrackInfo }[] };
}

export interface ListenCount {
  count: number;
}
