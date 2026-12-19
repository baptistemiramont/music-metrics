import { Fragment } from "react";
import clsx from "clsx";
import { msToDuration } from "../../../../services/stats";
import { Artist, Album, Track as TrackType } from "../../../../services/types";
import InlineArtist from "../../../../components/InlineArtist";
import InlineTrack from "../../../../components/InlineTrack";
import Text from "../../../../components/Text";
import PlayButton from "../../../../components/PlayButton";
import TrackOptions from "../../../../components/TrackOptions";
import { useMobile } from "../../../../services/hooks/hooks";
import { GridRowWrapper } from "../../../../components/Grid";
import InlineAlbum from "../../../../components/InlineAlbum";
import LongClickableTrack from "../../../../components/LongClickableTrack";
import s from "./index.module.css";
import { useTrackGrid } from "./TrackGrid";
import { pageOf } from "../../../../services/localFiles";
import type { TopItemMeasures } from "../../../../services/topBar";
import { useMeasureCells } from "../../measures";

interface TrackProps {
  track: TrackType;
  artists: Artist[];
  album?: Album;
  playable?: boolean;
  /** Its listens and its time, against those of the period and of the
   * number one */
  measures: TopItemMeasures;
  rank: number;
}

export default function Track(props: TrackProps) {
  const [isMobile, isTablet] = useMobile();
  const trackGrid = useTrackGrid();

  const { track, album, artists, playable, measures, rank } = props;
  const cells = useMeasureCells(measures);

  const columns = [
    {
      ...trackGrid.rank,
      node: (
        <Text size="normal" element="strong" className="number">
          #{rank}
        </Text>
      ),
    },
    {
      ...trackGrid.cover,
      node: playable && (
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
            element="div"
            track={track}
            size="normal"
            weight="bold"
          />
          <div className="subtitle">
            {artists.map((art, k, a) => (
              <Fragment key={art.id}>
                <InlineArtist artist={art} noStyle size="normal" />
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
        <InlineAlbum
          element="div"
          className="otext"
          album={album}
          size="normal"
        />
      ),
    },
    {
      ...trackGrid.duration,
      node: !isMobile && (
        <Text element="div" size="normal" className="number">
          {msToDuration(track.duration_ms)}
        </Text>
      ),
    },
    { ...trackGrid.count, node: cells.count },
    { ...trackGrid.total, node: cells.total },
    { ...trackGrid.options, node: !isMobile && <TrackOptions track={track} /> },
  ];

  return (
    <LongClickableTrack track={track}>
      <GridRowWrapper
        columns={columns}
        className="play-button-holder"
        to={pageOf("song", track)}
      />
    </LongClickableTrack>
  );
}
