import { AsyncLocalStorage } from "node:async_hooks";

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

// Named by the work that sends requests, around all it does: the requests
// sent outside any count as "other"
export const requestSource = new AsyncLocalStorage<RequestSource>();

export type SentOutcome = "answered" | "rateLimited" | "quota" | "failed";

// A request the queue sent Spotify, each time it sent it
export interface SentRequest {
  source: RequestSource;
  outcome: SentOutcome;
  sentAt: Date;
  // Its path, without the ids nor the parameters: /albums/{id}/tracks
  endpoint: string;
  // The wait Spotify asked for, after a rate limit or the quota
  retryAfterMs?: number;
  // When the quota is lifted
  until?: Date;
}

// A Spotify id: 22 letters and digits
const SPOTIFY_ID = /^[0-9A-Za-z]{22}$/;

// The path of a request, its ids and parameters left out
export function endpointOf(path: string) {
  const pathname = path.split("?")[0] ?? path;
  return pathname
    .split("/")
    .map((segment) => (SPOTIFY_ID.test(segment) ? "{id}" : segment))
    .join("/");
}
