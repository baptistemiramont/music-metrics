import clsx from "clsx";
import { RecapTopItem, SpotifyImage } from "@music-metrics/contract";
import IdealImage from "../../components/IdealImage";
import InlineAlbum from "../../components/InlineAlbum";
import InlineArtist from "../../components/InlineArtist";
import InlineTrack from "../../components/InlineTrack";
import s from "./index.module.css";

export type Kind = "songs" | "artists" | "albums";

// The name of an item of each kind, the artist under it, and its picture
export function itemOf(
  kind: Kind,
  { track, album, artist }: Pick<RecapTopItem, "track" | "album" | "artist">,
) {
  const by = artist && (
    <InlineArtist artist={artist} size="small" greyed element="div" />
  );
  if (kind === "songs" && track) {
    return {
      name: <InlineTrack track={track} size="normal" element="div" />,
      detail: by,
      images: album?.images,
    };
  }
  if (kind === "albums" && album) {
    return {
      name: <InlineAlbum album={album} size="normal" element="div" />,
      detail: by,
      images: album.images,
    };
  }
  return {
    name: artist && (
      <InlineArtist artist={artist} size="normal" element="div" />
    ),
    images: artist?.images,
    round: true,
  };
}

interface RowProps {
  // A row of a top has its place, the number ones of all time have none
  place?: number;
  // A row shows a cover, but for a genre
  cover?: boolean;
  images?: SpotifyImage[];
  // In place of the cover of an item that has none
  icon?: React.ReactNode;
  round?: boolean;
  name: React.ReactNode;
  detail?: React.ReactNode;
  value: string;
  // Drawn with the value, as the curve of a hook
  curve?: React.ReactNode;
  movement?: React.ReactNode;
}

// An item of a list of the recap, at its place
export default function Row({
  place,
  cover = true,
  images,
  icon,
  round,
  name,
  detail,
  value,
  curve,
  movement,
}: RowProps) {
  return (
    <li
      className={clsx(
        s.row,
        !cover && s.bare,
        place === undefined && s.unplaced,
      )}>
      {place !== undefined && <span className={s.place}>{place}</span>}
      {cover && (
        <div className={clsx(s.cover, round && s.round)}>
          {icon && !images?.length ? (
            <div className={s.icon}>{icon}</div>
          ) : (
            <IdealImage images={images ?? null} size={48} />
          )}
        </div>
      )}
      <div className={s.names}>
        {name}
        {detail}
      </div>
      <span className={clsx(s.value, curve !== undefined && s.withCurve)}>
        {value}
        {curve}
      </span>
      {movement}
    </li>
  );
}
