import { Popover } from "@mui/material";
import { useDispatch } from "react-redux";
import { VirtualElement } from "../RightClickable/RightClickable";
import { setPlaylistContext } from "../../services/redux/modules/playlist/reducer";
import { MenuItem } from "../ui/MenuItem/MenuItem";
import { MenuTitle } from "../MenuTitle/MenuTitle";
import { plural } from "../../services/numbers";

interface TrackSelectionPopupProps {
  anchor: VirtualElement | undefined;
  onClose: () => void;
  songIds: string[];
  // On listens of the history: how many are selected, and takes them out of
  // the statistics
  listenCount?: number;
  onRemove?: () => void;
}

export function TrackSelectionPopup({
  anchor,
  onClose,
  songIds,
  listenCount,
  onRemove,
}: TrackSelectionPopupProps) {
  const dispatch = useDispatch();

  const handlePlaylist = () => {
    onClose();
    dispatch(setPlaylistContext({ type: "specific", songIds }));
  };

  return (
    <Popover
      open={Boolean(anchor)}
      onClose={onClose}
      anchorEl={anchor ? { ...anchor, nodeType: 1 } : undefined}
      // PaperProps={{ className: s.root }}
      transformOrigin={{ horizontal: "left", vertical: "top" }}
      anchorOrigin={{ horizontal: "left", vertical: "bottom" }}>
      <MenuTitle>
        {plural(listenCount ?? songIds.length, listenCount ? "listen" : "song")}{" "}
        selected
      </MenuTitle>
      <MenuItem onClick={handlePlaylist}>Add to playlist</MenuItem>
      {onRemove && listenCount ? (
        <MenuItem
          onClick={() => {
            onClose();
            onRemove();
          }}>
          Remove {plural(listenCount, "listen")} from stats
        </MenuItem>
      ) : null}
    </Popover>
  );
}
