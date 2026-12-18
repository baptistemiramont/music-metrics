import { AdminAccount } from "../redux/modules/admin/reducer";
import { GlobalPreferences } from "../types";
import { delet, get, post, put } from "./http";

// The work of the server a request to Spotify is sent for
export type RequestSource =
  | "listens"
  | "imports"
  | "isrc"
  | "tracklists"
  | "logins"
  | "other";

// The requests sent over the last hour, 24 hours and 7 days
export type RequestCounts = { hour: number; day: number; week: number };

// A rate limit or a quota requests met, the rate limits close together as
// one, which counts them
export type SpotifyLimit = {
  source: RequestSource;
  endpoint: string;
  at: string;
  lastAt: string;
  count: number;
  // The wait Spotify asked for the last time
  retryAfterMs?: number;
} & ({ kind: "rateLimited" } | { kind: "quota"; until: string });

export type SpotifyRequests = {
  sources: Record<RequestSource, RequestCounts>;
  total: RequestCounts;
  // freedAt: when enough requests leave the 24 hours for the imports to
  // resume, null while there is room
  budget: { budget: number; used: number; freedAt: string | null };
  limits: SpotifyLimit[];
};

export const adminApi = {
  spotifyRequests: () => get<SpotifyRequests>("/global/spotify-requests"),
  globalPreferences: () => get<GlobalPreferences>("/global/preferences"),
  setGlobalPreferences: (preferences: Partial<GlobalPreferences>) =>
    post<GlobalPreferences>("/global/preferences", preferences),
  getAccounts: () => get<AdminAccount[]>("/accounts"),
  setAdmin: (id: string, status: boolean) => put(`/admin/${id}`, { status }),
  deleteUser: (id: string) => delet(`/account/${id}`),
};
