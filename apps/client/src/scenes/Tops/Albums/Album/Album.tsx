import { Fragment } from "react";
import s from "./index.module.css";
import { formatNumber } from "../../../../services/numbers";
import { msToDuration } from "../../../../services/stats";
import { Artist, Album as AlbumType } from "../../../../services/types";
import InlineArtist from "../../../../components/InlineArtist";
import ValueWithShare from "../../../../components/ValueWithShare";
import Text from "../../../../components/Text";
import { useMobile } from "../../../../services/hooks/hooks";
import { ColumnDescription, GridRowWrapper } from "../../../../components/Grid";
import IdealImage from "../../../../components/IdealImage";
import { useAlbumGrid } from "./AlbumGrid";
import InlineAlbum from "../../../../components/InlineAlbum";
import { pageOf } from "../../../../services/localFiles";
import { texts } from "../../texts";

interface AlbumProps {
  artists: Artist[];
  album: AlbumType;
  count: number;
  totalCount: number;
  duration: number;
  totalDuration: number;
  rank: number;
}

export default function Album({
  album,
  artists,
  duration,
  totalDuration,
  count,
  totalCount,
  rank,
}: AlbumProps) {
  const [isMobile] = useMobile();
  const albumGrid = useAlbumGrid();
  const t = texts().albums;

  const columns: ColumnDescription[] = [
    {
      ...albumGrid.rank,
      node: (
        <Text size="normal" element="strong" className="number">
          #{rank}
        </Text>
      ),
    },
    {
      ...albumGrid.cover,
      node: (
        <IdealImage
          className={s.cover}
          images={album.images}
          alt={t.cover}
          size={48}
          width={48}
          height={48}
        />
      ),
    },
    {
      ...albumGrid.title,
      node: (
        <div className={s.names}>
          <div>
            <InlineAlbum size="normal" weight="bold" album={album} />
          </div>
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
      ...albumGrid.count,
      node: (
        <ValueWithShare
          value={formatNumber(count)}
          share={count / totalCount}
        />
      ),
    },
    {
      ...albumGrid.total,
      node: !isMobile && (
        <ValueWithShare
          value={msToDuration(duration)}
          share={duration / totalDuration}
        />
      ),
    },
  ];

  return <GridRowWrapper columns={columns} to={pageOf("album", album)} />;
}
