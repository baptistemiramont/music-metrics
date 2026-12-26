import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Artist } from "@music-metrics/contract";
import { HTMLTag } from "../../services/types";
import { hasPage } from "../../services/localFiles";
import { selectBannedArtist } from "../../services/redux/modules/user/selector";
import BlockedTag from "../BlockedTag";
import Text from "../Text";
import { TextProps } from "../Text/Text";
import s from "./index.module.css";

type InlineArtistProps<T extends HTMLTag> = Omit<TextProps<T>, "children"> & {
  artist: Pick<Artist, "id" | "name">;
};

export default function InlineArtist<T extends HTMLTag = "div">({
  artist,
  ...other
}: InlineArtistProps<T>) {
  const banned = useSelector(selectBannedArtist(artist.id));

  return (
    <Text title={artist.name} {...other}>
      {hasPage(artist) ? (
        <Link to={`/artist/${artist.id}`} className={s.root}>
          {artist.name}
        </Link>
      ) : (
        artist.name
      )}
      {banned && <BlockedTag />}
    </Text>
  );
}
