import { User } from "../redux/modules/user/types";
import { SpotifyMe } from "../types";
import { axios, get, post, put } from "./http";

export const accountApi = {
  logout: () => axios.post("/logout"),
  me: () => get<{ status: true; user: User } | { status: false }>("/me"),
  sme: () => get<SpotifyMe>("/oauth/spotify/me"),
  rename: (newName: string) => put("/rename", { newName }),
  setSetting: (settingName: keyof User["settings"], settingValue: any) =>
    axios.post("/settings", { [settingName]: settingValue }),
  generatePublicToken: () => post<string>("/generate-public-token"),
  deletePublicToken: () => post<string>("/delete-public-token"),
};
