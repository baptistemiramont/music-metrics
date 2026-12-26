import type { Instant } from "./common.ts";

export interface GlobalPreferences {
  allowRegistrations: boolean;
  allowAffinity: boolean;
  // The requests to Spotify the instance may send over the last 24 hours
  requestBudget: number;
}

export interface AdminAccount {
  id: string;
  username: string;
  admin: boolean;
  // Missing until its first listen
  firstListenedAt?: Instant;
}

// The work of the server a request to Spotify is sent for
export const REQUEST_SOURCES = [
  "listens",
  "imports",
  "isrc",
  "tracklists",
  "logins",
  "other",
] as const;
export type RequestSource = (typeof REQUEST_SOURCES)[number];

// The requests sent over the last hour, 24 hours and 7 days
export type RequestCounts = { hour: number; day: number; week: number };

// A rate limit or a quota requests met, the rate limits close together as
// one, which counts them
export type SpotifyLimit = {
  source: RequestSource;
  endpoint: string;
  at: Instant;
  lastAt: Instant;
  count: number;
  // The wait Spotify asked for the last time
  retryAfterMs?: number;
  // until: when the quota is lifted
} & ({ kind: "rateLimited" } | { kind: "quota"; until: Instant });

export type SpotifyRequests = {
  sources: Record<RequestSource, RequestCounts>;
  total: RequestCounts;
  // freedAt: when enough requests leave the 24 hours for the imports to
  // resume, null while there is room
  budget: { budget: number; used: number; freedAt: Instant | null };
  limits: SpotifyLimit[];
};
