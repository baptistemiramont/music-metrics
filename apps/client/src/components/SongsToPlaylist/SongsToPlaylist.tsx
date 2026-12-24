import { Button } from "@mui/material";
import { useState } from "react";
import { useIsGuest } from "../../services/hooks/hooks";
import { isLocal } from "../../services/localFiles";
import { alertMessage } from "../../services/redux/modules/message/reducer";
import { setPlaylistContext } from "../../services/redux/modules/playlist/reducer";
import { useAppDispatch } from "../../services/redux/tools";
import { DEFAULT_PLAYLIST_NB } from "../PlaylistDialog/PlaylistDialog";
import { texts } from "./texts";
import s from "./index.module.css";

type Song = { id: string };

interface SongsToPlaylistProps {
  // Proposed for the playlist, which can take another
  name: string;
  // All the songs of the list, those not shown too, asked for on demand
  songs: () => Song[] | Promise<Song[]>;
}

// Makes a playlist of a list of songs, in their order
export default function SongsToPlaylist({ name, songs }: SongsToPlaylistProps) {
  const dispatch = useAppDispatch();
  const isGuest = useIsGuest();
  const [loading, setLoading] = useState(false);
  const t = texts();

  if (isGuest) {
    return null;
  }

  const create = async () => {
    setLoading(true);
    try {
      const onSpotify = (await songs()).filter((song) => !isLocal(song));
      dispatch(
        onSpotify.length === 0
          ? alertMessage({ level: "error", message: t.onlyLocal })
          : setPlaylistContext({
              type: "list",
              name,
              // Each once: a song can lead this day in several years
              songIds: [...new Set(onSpotify.map(({ id }) => id))],
              nb: DEFAULT_PLAYLIST_NB,
            }),
      );
    } catch (e) {
      console.error(e);
      dispatch(alertMessage({ level: "error", message: t.notLoaded }));
    }
    setLoading(false);
  };

  return (
    <Button
      className={s.create}
      color="inherit"
      disabled={loading}
      onClick={create}>
      {t.create}
    </Button>
  );
}
