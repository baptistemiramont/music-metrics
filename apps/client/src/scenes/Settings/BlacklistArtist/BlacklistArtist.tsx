import { CircularProgress, IconButton } from "@mui/material";
import { useState } from "react";
import { useSelector } from "react-redux";
import UnblacklistIcon from "@mui/icons-material/CloseRounded";
import ResourceSearch from "../../../components/SiderSearch";
import Text from "../../../components/Text";
import { api } from "../../../services/apis/api";
import { useLoadByIds } from "../../../services/hooks/hooks";
import { selectBlacklistedArtists } from "../../../services/redux/modules/user/selector";
import { compact } from "../../../services/tools";
import { Artist } from "../../../services/types";
import BlacklistArtistDialog from "../../../components/BlacklistArtistDialog";
import InlineArtist from "../../../components/InlineArtist";
import TitleCard from "../../../components/TitleCard";
import IdealImage from "../../../components/IdealImage";
import { texts } from "../texts";
import s from "./index.module.css";

export default function BlacklistArtist() {
  const [askedBlacklist, setAskedBlacklist] = useState<Artist | undefined>();
  const [askedUnblacklist, setAskedUnblacklist] = useState<
    Artist | undefined
  >();
  const blacklisted = useSelector(selectBlacklistedArtists);
  const { items: artists, loaded } = useLoadByIds(blacklisted, api.getArtists);
  const t = texts().blacklist;

  const askBlacklist = (artist: Artist) => {
    setAskedBlacklist(artist);
  };

  const askUnblacklist = (artist: Artist) => {
    setAskedUnblacklist(artist);
  };

  if (!loaded) {
    return <CircularProgress />;
  }

  const askedArtist = askedBlacklist ?? askedUnblacklist;

  return (
    <TitleCard title={t.title}>
      <Text element="span" className={s.marginbottom} size="normal">
        {t.explain}
      </Text>
      <div className={s.root}>
        <ResourceSearch
          showShortcut={false}
          onArtistClick={askBlacklist}
          inputClassname={s.search}
        />
        {blacklisted.length === 0 && (
          <Text className={s.none} size="normal">
            {t.none}
          </Text>
        )}
        {compact(blacklisted.map((b) => artists[b])).map((artist) => (
          <div key={artist.id} className={s.artist}>
            <IdealImage
              className={s.artistcover}
              images={artist.images}
              size={48}
              width={48}
              height={48}
              alt={t.image}
            />
            <InlineArtist artist={artist} size="normal" />
            <IconButton
              className={s.unblacklist}
              onClick={() => askUnblacklist(artist)}>
              <UnblacklistIcon />
            </IconButton>
          </div>
        ))}
        <BlacklistArtistDialog
          artistId={askedArtist?.id}
          artistName={askedArtist?.name}
          blacklisted={Boolean(askedUnblacklist)}
          onClose={() => {
            setAskedBlacklist(undefined);
            setAskedUnblacklist(undefined);
          }}
        />
      </div>
    </TitleCard>
  );
}
