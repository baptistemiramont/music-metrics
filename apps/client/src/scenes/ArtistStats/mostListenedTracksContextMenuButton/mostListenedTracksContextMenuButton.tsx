import { useDispatch } from "react-redux";
import ThreePoints from "../../../components/ThreePoints";
import { setPlaylistContext } from "../../../services/redux/modules/playlist/reducer";
import { texts } from "../texts";

interface MostListenedTracksContextMenuButtonProps {
  artistId: string;
}

export function MostListenedTracksContextMenuButton({
  artistId,
}: MostListenedTracksContextMenuButtonProps) {
  const dispatch = useDispatch();

  function handleCreatePlaylist() {
    dispatch(setPlaylistContext({ type: "top-artist", nb: 10, artistId }));
  }

  return (
    <ThreePoints
      items={[
        { label: texts().menu.createPlaylist, onClick: handleCreatePlaylist },
      ]}
    />
  );
}
