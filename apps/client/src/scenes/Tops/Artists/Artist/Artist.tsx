import { formatNumber } from "../../../../services/numbers";
import { msToDuration } from "../../../../services/stats";
import { Artist as ArtistType } from "../../../../services/types";
import InlineArtist from "../../../../components/InlineArtist";
import ValueWithShare from "../../../../components/ValueWithShare";
import Text from "../../../../components/Text";
import { useMobile } from "../../../../services/hooks/hooks";
import { ColumnDescription, GridRowWrapper } from "../../../../components/Grid";
import IdealImage from "../../../../components/IdealImage";
import s from "./index.module.css";
import { useArtistGrid } from "./ArtistGrid";
import { pageOf } from "../../../../services/localFiles";
import { texts } from "../../texts";

interface ArtistProps {
  artist: ArtistType;
  count: number;
  totalCount: number;
  duration: number;
  totalDuration: number;
  rank: number;
}

export default function Artist({
  artist,
  duration,
  totalDuration,
  count,
  totalCount,
  rank,
}: ArtistProps) {
  const [isMobile, isTablet] = useMobile();
  const artistGrid = useArtistGrid();
  const t = texts().artists;

  const genres = artist.genres.join(", ");

  const columns: ColumnDescription[] = [
    {
      ...artistGrid.rank,
      node: (
        <Text size="normal" element="strong" className="number">
          #{rank}
        </Text>
      ),
    },
    {
      ...artistGrid.cover,
      node: (
        <IdealImage
          images={artist.images}
          size={48}
          alt={t.cover}
          className={s.cover}
          width={48}
          height={48}
        />
      ),
    },
    {
      ...artistGrid.title,
      node: (
        <Text size="normal" className="otext">
          <InlineArtist size="normal" weight="bold" artist={artist} />
        </Text>
      ),
    },
    {
      ...artistGrid.genres,
      node: !isTablet && (
        <Text size="normal" greyed className="otext" title={genres}>
          {genres}
        </Text>
      ),
    },
    {
      ...artistGrid.count,
      node: (
        <ValueWithShare
          value={formatNumber(count)}
          share={count / totalCount}
        />
      ),
    },
    {
      ...artistGrid.total,
      node: !isMobile && (
        <ValueWithShare
          value={msToDuration(duration)}
          share={duration / totalDuration}
        />
      ),
    },
  ];

  return <GridRowWrapper columns={columns} to={pageOf("artist", artist)} />;
}
