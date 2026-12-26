import { Playlist } from "@music-metrics/contract";
import { api } from "../../../apis/api";
import { texts } from "../../texts";
import { myAsyncThunk } from "../../tools";
import { alertMessage } from "../message/reducer";
import { PlaylistContext } from "./types";

export const fetchPlaylists = myAsyncThunk<Playlist[] | null, void>(
  "@playlist/fetch",
  async () => {
    try {
      const { data } = await api.getPlaylists();
      return data;
    } catch (e) {
      console.error(e);
    }
    return null;
  },
);

type AddToPlaylistPayload =
  | { id: string; context: PlaylistContext }
  | { id: undefined; name: string; context: PlaylistContext };

export const addToPlaylist = myAsyncThunk<void, AddToPlaylistPayload>(
  "@playlist/add",
  async (payload, tapi) => {
    try {
      await api.addToPlaylist(
        payload.id,
        "name" in payload ? payload.name : undefined,
        payload.context,
      );
      tapi.dispatch(
        alertMessage({ level: "success", message: texts().playlist.saved }),
      );
      tapi.dispatch(fetchPlaylists()).catch(console.error);
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({ level: "error", message: texts().playlist.notSaved }),
      );
      throw e;
    }
  },
);
