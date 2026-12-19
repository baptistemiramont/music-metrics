import { useMobile } from "../../../../services/hooks/hooks";
import { GridRowWrapper } from "../../../../components/Grid";
import { sortableBy } from "../../../../components/SortableColumn";
import { Sorting, topSongColumns } from "../../../../services/listOrder";
import { useMeasures } from "../../measures";
import { texts } from "../../texts";
import { useTrackGrid } from "./TrackGrid";

type Column = keyof typeof topSongColumns;

interface TrackHeaderProps {
  sorting: Sorting<Column>;
  onSort: (column: Column) => void;
}

export default function TrackHeader({ sorting, onSort }: TrackHeaderProps) {
  const [isMobile, isTablet] = useMobile();

  const trackGrid = useTrackGrid();

  const { shown, aligned } = useMeasures();
  const sortable = sortableBy(sorting, onSort);
  const t = texts().columns;

  const columns = [
    { ...trackGrid.rank, node: sortable("rank", "#") },
    { ...trackGrid.cover, node: <div aria-label={t.cover} /> },
    { ...trackGrid.title, node: sortable("name", t.title) },
    { ...trackGrid.album, node: !isTablet && sortable("album", t.albumName) },
    {
      ...trackGrid.duration,
      node: !isMobile && sortable("duration", t.duration),
    },
    {
      ...trackGrid.count,
      node: shown.count && sortable("count", t.count, aligned),
    },
    {
      ...trackGrid.total,
      node: shown.total && sortable("total", t.total, aligned),
    },
    { ...trackGrid.options, node: !isMobile && <div aria-label={t.options} /> },
  ];

  return <GridRowWrapper header columns={columns} />;
}
