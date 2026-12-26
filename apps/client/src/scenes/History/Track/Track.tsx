import { Fragment } from "react";
import clsx from "clsx";
import { Album, Artist, Track as TrackType } from "@music-metrics/contract";
import { msToDuration } from "../../../services/stats";
import InlineArtist from "../../../components/InlineArtist";
import Text from "../../../components/Text";
import TrackOptions from "../../../components/TrackOptions";
import InlineTrack from "../../../components/InlineTrack";
import { GridRowWrapper } from "../../../components/Grid";
import PlayButton from "../../../components/PlayButton";
import { useMobile } from "../../../services/hooks/hooks";
import LongClickableTrack from "../../../components/LongClickableTrack";
import InlineAlbum from "../../../components/InlineAlbum";
import { DateFormatter } from "../../../services/date";
import { trackGrid } from "./TrackGrid";
import s from "./index.module.css";
import { pageOf } from "../../../services/localFiles";

interface TrackProps {
  listenedAt?: Date;
  // How long it was played, which a local file may not tell otherwise.
  listenedFor: number;
  track: TrackType;
  artists: Artist[];
  album?: Album;
  // Takes the listen out of the statistics, for the account itself only
  onRemove?: () => void;
}

export default function Track({
  track,
  album,
  artists,
  listenedAt,
  listenedFor,
  onRemove,
}: TrackProps) {
  const [isMobile, isTablet] = useMobile();

  const columns = [
    {
      ...trackGrid.cover,
      node: (
        <PlayButton
          id={track.id}
          covers={album?.images ?? []}
          isLocal={track.is_local}
        />
      ),
    },
    {
      ...trackGrid.title,
      node: (
        <div className={clsx("otext", s.names)}>
          <InlineTrack
            track={track}
            size="normal"
            weight="bold"
            element="div"
          />
          <div className="subtitle">
            {artists.map((art, k, a) => (
              <Fragment key={art.id}>
                <InlineArtist size="normal" artist={art} noStyle />
                {k !== a.length - 1 && ", "}
              </Fragment>
            ))}
          </div>
        </div>
      ),
    },
    {
      ...trackGrid.album,
      node: !isTablet && album && (
        <InlineAlbum className="otext" size="normal" album={album} />
      ),
    },
    {
      ...trackGrid.duration,
      node: !isMobile && (
        <Text size="normal" className="number">
          {msToDuration(listenedFor)}
        </Text>
      ),
    },
    {
      ...trackGrid.listened(isMobile),
      node: listenedAt && (
        <Text size="normal" className="number">
          {isMobile
            ? DateFormatter.shortListenedAt(listenedAt)
            : DateFormatter.listenedAt(listenedAt)}
        </Text>
      ),
    },
    {
      ...trackGrid.option,
      node: !isMobile && <TrackOptions track={track} onRemove={onRemove} />,
    },
  ];

  return (
    <LongClickableTrack track={track} onRemove={onRemove}>
      <GridRowWrapper
        className="play-button-holder"
        columns={columns}
        to={pageOf("song", track)}
      />
    </LongClickableTrack>
  );
}
