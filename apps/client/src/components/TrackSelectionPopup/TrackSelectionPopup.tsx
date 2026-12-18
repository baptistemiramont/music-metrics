import { Popover } from "@mui/material";
import { useDispatch } from "react-redux";
import { VirtualElement } from "../RightClickable/RightClickable";
import { setPlaylistContext } from "../../services/redux/modules/playlist/reducer";
import { MenuItem } from "../ui/MenuItem/MenuItem";
import { MenuTitle } from "../MenuTitle/MenuTitle";
import { texts } from "./texts";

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
  const t = texts();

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
        {t.selected(listenCount ?? songIds.length, Boolean(listenCount))}
      </MenuTitle>
      <MenuItem onClick={handlePlaylist}>{t.addToPlaylist}</MenuItem>
      {onRemove && listenCount ? (
        <MenuItem
          onClick={() => {
            onClose();
            onRemove();
          }}>
          {t.remove(listenCount)}
        </MenuItem>
      ) : null}
    </Popover>
  );
}
