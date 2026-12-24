import {
  FormControl,
  OutlinedInput,
  InputLabel,
  MenuItem,
  Select,
  Tab,
  Tabs,
} from "@mui/material";
import { Box } from "@mui/system";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  clearPlaylistContext,
  setPlaylistContext,
} from "../../services/redux/modules/playlist/reducer";
import {
  selectPlaylistContext,
  selectPlaylists,
} from "../../services/redux/modules/playlist/selector";
import {
  addToPlaylist,
  fetchPlaylists,
} from "../../services/redux/modules/playlist/thunk";
import { useAppDispatch } from "../../services/redux/tools";
import Dialog from "../Dialog";
import IdealImage from "../IdealImage";
import LoadingButton from "../LoadingButton";
import TabPanel from "../TabPanel";
import Text from "../Text";
import CountChooser from "./CountChooser";
import s from "./index.module.css";
import { texts } from "./texts";

export const DEFAULT_PLAYLIST_NB = 50;

export default function PlaylistDialog() {
  const dispatch = useAppDispatch();
  const t = texts().dialog;
  const playlists = useSelector(selectPlaylists);
  const context = useSelector(selectPlaylistContext);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState(0);
  // Null until it is typed: the name the list proposes, if any
  const [typedName, setTypedName] = useState<string | null>(null);
  const playlistName =
    typedName ?? (context?.type === "list" ? context.name : "");
  const [selectedPlaylist, setSelectedPlaylist] = useState("");
  const [requested, setRequested] = useState(false);

  const changeNumber = (newNb: number) => {
    if (!context || context.type === "specific") {
      return;
    }
    dispatch(setPlaylistContext({ ...context, nb: newNb }));
  };

  const reset = () => {
    dispatch(clearPlaylistContext());
    setTypedName(null);
    setSelectedPlaylist("");
    setTab(0);
    setLoading(false);
  };

  const open = !!context;

  useEffect(() => {
    if (open && !playlists && !requested) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRequested(true);
      dispatch(fetchPlaylists()).catch(console.error);
    }
  }, [dispatch, open, playlists, requested]);

  const canAdd =
    (tab === 0 && !!playlistName) || (tab === 1 && !!selectedPlaylist);

  const add = async () => {
    if (!context || !canAdd) {
      return;
    }
    setLoading(true);
    const added = await dispatch(
      addToPlaylist({
        id: tab === 1 ? selectedPlaylist : undefined,
        name: playlistName,
        context,
      }),
    );
    // Kept open once it failed, to try again
    if (addToPlaylist.fulfilled.match(added)) {
      reset();
    } else {
      setLoading(false);
    }
  };

  return (
    <Dialog onClose={reset} open={open} title={t.title}>
      <Text className={s.text} element="div" size="normal">
        {t.explanation}
      </Text>
      <Box sx={{ borderBottom: 1, borderColor: "divider" }} className={s.tabs}>
        <Tabs value={tab} onChange={(_, value) => setTab(value)}>
          <Tab label={t.createTab} />
          <Tab label={t.existingTab} />
        </Tabs>
      </Box>
      <TabPanel index={0} value={tab}>
        <OutlinedInput
          fullWidth
          placeholder={t.name}
          value={playlistName}
          onChange={(ev) => setTypedName(ev.target.value)}
        />
      </TabPanel>
      <TabPanel index={1} value={tab}>
        <FormControl fullWidth>
          <InputLabel id="playlist">{t.select}</InputLabel>
          <Select
            classes={{ select: s.playlistItem }}
            labelId="playlist"
            label={t.select}
            value={selectedPlaylist}
            onChange={(ev) => setSelectedPlaylist(ev.target.value)}>
            {playlists?.map((playlist) => (
              <MenuItem key={playlist.id} value={playlist.id}>
                <IdealImage
                  alt={t.cover}
                  className={s.playlistCover}
                  images={playlist.images}
                  size={50}
                />
                {playlist.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </TabPanel>
      {context && context.type !== "specific" && (
        <CountChooser value={context.nb} setValue={changeNumber} />
      )}
      <div className={s.button}>
        <LoadingButton
          loading={loading}
          variant="contained"
          onClick={add}
          disabled={!canAdd}>
          {selectedPlaylist ? t.add : t.create}
        </LoadingButton>
      </div>
    </Dialog>
  );
}
