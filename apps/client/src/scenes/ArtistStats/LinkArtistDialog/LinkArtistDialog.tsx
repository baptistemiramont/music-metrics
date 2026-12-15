import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Dialog from "../../../components/Dialog";
import { SearchPaper } from "../../../components/SiderSearch/searchPaper/searchPaper";
import Text from "../../../components/Text";
import { api } from "../../../services/apis/api";
import { useConditionalAPI } from "../../../services/hooks/hooks";
import { isLocal } from "../../../services/localFiles";
import { Artist } from "../../../services/types";

interface LinkArtistDialogProps {
  open: boolean;
  artistId: string;
  artistName: string;
  onClose: () => void;
}

const ignore = () => undefined;

export default function LinkArtistDialog({
  open,
  artistId,
  artistName,
  onClose,
}: LinkArtistDialogProps) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [results, loading] = useConditionalAPI(
    search.length >= 3,
    api.search,
    search,
  );

  const link = async (artist: Artist) => {
    await api.linkLocalArtist(artistId, artist.id);
    onClose();
    navigate(`/artist/${artist.id}`);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Link ${artistName} to a Spotify artist`}>
      <Text size="normal">
        Its local files will count for the artist you choose, as if you listened
        to them on Spotify.
      </Text>
      <SearchPaper
        loading={loading}
        artists={results?.artists.filter((artist) => !isLocal(artist))}
        tracks={undefined}
        albums={undefined}
        text={search}
        onChangeText={setSearch}
        onArtistClick={link}
        onTrackClick={ignore}
        onAlbumClick={ignore}
        displays={["artist"]}
      />
    </Dialog>
  );
}
