import { useNavigate } from "react-router-dom";

import BlacklistArtistDialog from "../../../components/BlacklistArtistDialog";
import ThreePoints from "../../../components/ThreePoints";
import { ThreePointItem } from "../../../components/ThreePoints/ThreePoints";
import { api } from "../../../services/apis/api";
import {
  useConditionalAPI,
  useIsGuest,
  useBooleanState,
} from "../../../services/hooks/hooks";
import { hasPage, isLocal } from "../../../services/localFiles";
import { compact, conditionalEntry } from "../../../services/tools";
import { Artist } from "../../../services/types";
import LinkArtistDialog from "../LinkArtistDialog";

interface ArtistContextMenuProps {
  artistId: string;
  artistName: string;
  blacklisted: boolean;
}

export default function ArtistContextMenu({
  artistId,
  artistName,
  blacklisted,
}: ArtistContextMenuProps) {
  const navigate = useNavigate();
  const [open, setOpen, setClosed] = useBooleanState();
  const [linking, setLinking, setNotLinking] = useBooleanState();
  const isGuest = useIsGuest();
  const local = isLocal({ id: artistId });
  const [linked] = useConditionalAPI(
    !local && !isGuest,
    api.getLinkedLocalArtists,
    artistId,
  );

  // Its files go back to the local artist, whose page shows them.
  const unlink = async (localArtist: Artist) => {
    await api.unlinkLocalArtist(localArtist.id);
    navigate(`/artist/${localArtist.id}`);
  };

  const items: Array<ThreePointItem> = compact([
    conditionalEntry(
      { label: "Link to a Spotify artist", onClick: setLinking },
      !isGuest && local && hasPage({ id: artistId }),
    ),
    ...(linked ?? []).map((localArtist) => ({
      label: `Unlink local ${localArtist.name}`,
      onClick: () => unlink(localArtist),
    })),
    conditionalEntry(
      { label: "Blacklist", onClick: setOpen, style: "destructive" },
      !blacklisted,
    ),
    conditionalEntry(
      { label: "Unblacklist", onClick: setOpen, style: "destructive" },
      blacklisted,
    ),
  ]);

  return (
    <>
      <ThreePoints items={items} />
      <BlacklistArtistDialog
        blacklisted={blacklisted}
        artistId={open ? artistId : undefined}
        artistName={artistName}
        onClose={setClosed}
      />
      <LinkArtistDialog
        open={linking}
        artistId={artistId}
        artistName={artistName}
        onClose={setNotLinking}
      />
    </>
  );
}
