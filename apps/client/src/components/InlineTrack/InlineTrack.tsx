import { Link } from "react-router-dom";
import { Track } from "@music-metrics/contract";
import { hasPage } from "../../services/localFiles";
import { HTMLTag } from "../../services/types";
import LocalTag from "../LocalTag";
import Text, { TextProps } from "../Text/Text";
import s from "./index.module.css";

type InlineTrackProps<T extends HTMLTag> = Omit<TextProps<T>, "children"> & {
  track: Pick<Track, "id" | "name" | "is_local">;
};

export default function InlineTrack<T extends HTMLTag = "div">({
  track,
  ...other
}: InlineTrackProps<T>) {
  return (
    <Text title={track.name} {...other}>
      {hasPage(track) ? (
        <Link to={`/song/${track.id}`} className={s.root}>
          {track.name}
        </Link>
      ) : (
        track.name
      )}
      {track.is_local && <LocalTag />}
    </Text>
  );
}
