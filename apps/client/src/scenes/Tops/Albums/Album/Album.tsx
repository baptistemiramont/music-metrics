import { Fragment } from "react";
import s from "./index.module.css";
import { Artist, Album as AlbumType } from "../../../../services/types";
import InlineArtist from "../../../../components/InlineArtist";
import Text from "../../../../components/Text";
import { ColumnDescription, GridRowWrapper } from "../../../../components/Grid";
import IdealImage from "../../../../components/IdealImage";
import { useAlbumGrid } from "./AlbumGrid";
import InlineAlbum from "../../../../components/InlineAlbum";
import { pageOf } from "../../../../services/localFiles";
import type { TopItemMeasures } from "../../../../services/topBar";
import { useMeasureCells } from "../../measures";
import { texts } from "../../texts";

interface AlbumProps {
  artists: Artist[];
  album: AlbumType;
  /** Its listens and its time, against those of the period and of the
   * number one */
  measures: TopItemMeasures;
  rank: number;
}

export default function Album({ album, artists, measures, rank }: AlbumProps) {
  const albumGrid = useAlbumGrid();
  const cells = useMeasureCells(measures);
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
    { ...albumGrid.count, node: cells.count },
    { ...albumGrid.total, node: cells.total },
  ];

  return <GridRowWrapper columns={columns} to={pageOf("album", album)} />;
}
