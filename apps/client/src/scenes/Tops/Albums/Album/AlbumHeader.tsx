import { GridRowWrapper } from "../../../../components/Grid";
import { sortableBy } from "../../../../components/SortableColumn";
import { Sorting, topAlbumColumns } from "../../../../services/listOrder";
import { useAlbumGrid } from "./AlbumGrid";
import { useMobile } from "../../../../services/hooks/hooks";

type Column = keyof typeof topAlbumColumns;

interface AlbumHeaderProps {
  sorting: Sorting<Column>;
  onSort: (column: Column) => void;
}

export default function AlbumHeader({ sorting, onSort }: AlbumHeaderProps) {
  const [isMobile] = useMobile();
  const albumGrid = useAlbumGrid();

  const sortable = sortableBy(sorting, onSort);

  const columns = [
    { ...albumGrid.rank, node: sortable("rank", "#") },
    { ...albumGrid.cover, node: <div /> },
    { ...albumGrid.title, node: sortable("name", "Album name") },
    {
      ...albumGrid.count,
      node: sortable("count", "Count", isMobile ? "right" : undefined),
    },
    { ...albumGrid.total, node: !isMobile && sortable("total", "Total") },
  ];

  return <GridRowWrapper header columns={columns} />;
}
