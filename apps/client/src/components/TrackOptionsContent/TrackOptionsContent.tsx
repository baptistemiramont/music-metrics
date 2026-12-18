import { useMobile } from "../../services/hooks/hooks";
import { setPlaylistContext } from "../../services/redux/modules/playlist/reducer";
import { playTrack } from "../../services/redux/modules/user/thunk";
import { useAppDispatch } from "../../services/redux/tools";
import { Track } from "../../services/types";
import { MenuItem } from "../ui/MenuItem/MenuItem";

interface TrackOptionsContentProps {
  onClose: () => void;
  track: Track;
  // On a listen of the history: takes it out of the statistics
  onRemove?: () => void;
}

export default function TrackOptionsContent({
  onClose,
  track,
  onRemove,
}: TrackOptionsContentProps) {
  const dispatch = useAppDispatch();
  const [isMobile] = useMobile();

  const add = () => {
    onClose();
    dispatch(setPlaylistContext({ type: "specific", songIds: [track.id] }));
  };

  const play = () => {
    dispatch(playTrack(track.id)).catch(console.error);
  };

  const remove = () => {
    onClose();
    onRemove?.();
  };

  // Nothing can be asked of Spotify about a local file.
  return (
    <>
      {isMobile && !track.is_local && <MenuItem onClick={play}>Play</MenuItem>}
      {!track.is_local && <MenuItem onClick={add}>Add to playlist</MenuItem>}
      {onRemove && <MenuItem onClick={remove}>Remove from stats</MenuItem>}
    </>
  );
}
