import { AdminAccount } from "../redux/modules/admin/reducer";
import { GlobalPreferences } from "../types";
import { delet, get, post, put } from "./http";

export const adminApi = {
  globalPreferences: () => get<GlobalPreferences>("/global/preferences"),
  setGlobalPreferences: (preferences: Partial<GlobalPreferences>) =>
    post<GlobalPreferences>("/global/preferences", preferences),
  getAccounts: () => get<AdminAccount[]>("/accounts"),
  setAdmin: (id: string, status: boolean) => put(`/admin/${id}`, { status }),
  deleteUser: (id: string) => delet(`/account/${id}`),
};
