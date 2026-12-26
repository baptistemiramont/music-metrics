import { Link } from "react-router-dom";
import { Album } from "@music-metrics/contract";
import { HTMLTag } from "../../services/types";
import { hasPage } from "../../services/localFiles";
import Text from "../Text";
import { TextProps } from "../Text/Text";
import s from "./index.module.css";

type InlineAlbumProps<T extends HTMLTag> = Omit<TextProps<T>, "children"> & {
  album: Pick<Album, "id" | "name">;
};

export default function InlineAlbum<T extends HTMLTag = "div">({
  album,
  ...other
}: InlineAlbumProps<T>) {
  return (
    <Text {...other} title={album.name}>
      {hasPage(album) ? (
        <Link to={`/album/${album.id}`} className={s.root}>
          {album.name}
        </Link>
      ) : (
        album.name
      )}
    </Text>
  );
}
