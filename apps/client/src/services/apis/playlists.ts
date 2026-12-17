import { Playlist, PlaylistContext } from "../redux/modules/playlist/types";
import { axios, get, post } from "./http";

export const playlistsApi = {
  getPlaylists: () => get<Playlist[]>("/spotify/playlists"),
  addToPlaylist: (
    id: string | undefined,
    name: string | undefined,
    context: PlaylistContext,
  ) => post("/spotify/playlist/create", { playlistId: id, name, ...context }),
  play: (id: string) => axios.post("/spotify/play", { id }),
};
