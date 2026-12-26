import {
  AdminAccount,
  GlobalPreferences,
  SpotifyRequests,
} from "@music-metrics/contract";
import { delet, get, post, put } from "./http";

export const adminApi = {
  spotifyRequests: () => get<SpotifyRequests>("/global/spotify-requests"),
  globalPreferences: () => get<GlobalPreferences>("/global/preferences"),
  setGlobalPreferences: (preferences: Partial<GlobalPreferences>) =>
    post<GlobalPreferences>("/global/preferences", preferences),
  getAccounts: () => get<AdminAccount[]>("/accounts"),
  setAdmin: (id: string, status: boolean) => put(`/admin/${id}`, { status }),
  deleteUser: (id: string) => delet(`/account/${id}`),
};
