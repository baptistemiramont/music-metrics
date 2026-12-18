import { useMobile } from "../../../../services/hooks/hooks";
import { GridRowWrapper } from "../../../../components/Grid";
import { sortableBy } from "../../../../components/SortableColumn";
import { Sorting, topSongColumns } from "../../../../services/listOrder";
import { useTrackGrid } from "./TrackGrid";

type Column = keyof typeof topSongColumns;

interface TrackHeaderProps {
  sorting: Sorting<Column>;
  onSort: (column: Column) => void;
}

export default function TrackHeader({ sorting, onSort }: TrackHeaderProps) {
  const [isMobile, isTablet] = useMobile();

  const trackGrid = useTrackGrid();

  const sortable = sortableBy(sorting, onSort);

  const columns = [
    { ...trackGrid.rank, node: sortable("rank", "#") },
    { ...trackGrid.cover, node: <div aria-label="cover" /> },
    { ...trackGrid.title, node: sortable("name", "Title") },
    { ...trackGrid.album, node: !isTablet && sortable("album", "Album name") },
    {
      ...trackGrid.duration,
      node: !isMobile && sortable("duration", "Duration"),
    },
    {
      ...trackGrid.count,
      node: sortable("count", "Count", isMobile ? "right" : undefined),
    },
    { ...trackGrid.total, node: !isMobile && sortable("total", "Total") },
    {
      ...trackGrid.options,
      node: !isMobile && <div aria-label="option-menu" />,
    },
  ];

  return <GridRowWrapper header columns={columns} />;
}
