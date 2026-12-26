import { Playlist } from "@music-metrics/contract";
import { PlaylistContext } from "../redux/modules/playlist/types";
import { axios, get, post } from "./http";

// What the server makes a playlist of: the songs of a list are sent one by
// one, as those chosen by hand
const sourceOf = (context: PlaylistContext) =>
  context.type === "list"
    ? { type: "specific", songIds: context.songIds.slice(0, context.nb) }
    : context;

export const playlistsApi = {
  getPlaylists: () => get<Playlist[]>("/spotify/playlists"),
  addToPlaylist: (
    id: string | undefined,
    name: string | undefined,
    context: PlaylistContext,
  ) =>
    post("/spotify/playlist/create", {
      playlistId: id,
      name,
      ...sourceOf(context),
    }),
  play: (id: string) => axios.post("/spotify/play", { id }),
};
