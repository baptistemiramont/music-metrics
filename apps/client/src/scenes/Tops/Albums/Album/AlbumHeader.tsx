import { GridRowWrapper } from "../../../../components/Grid";
import { sortableBy } from "../../../../components/SortableColumn";
import { Sorting, topAlbumColumns } from "../../../../services/listOrder";
import { useAlbumGrid } from "./AlbumGrid";
import { useMeasures } from "../../measures";
import { texts } from "../../texts";

type Column = keyof typeof topAlbumColumns;

interface AlbumHeaderProps {
  sorting: Sorting<Column>;
  onSort: (column: Column) => void;
}

export default function AlbumHeader({ sorting, onSort }: AlbumHeaderProps) {
  const albumGrid = useAlbumGrid();

  const { shown, aligned } = useMeasures();
  const sortable = sortableBy(sorting, onSort);
  const t = texts().columns;

  const columns = [
    { ...albumGrid.rank, node: sortable("rank", "#") },
    { ...albumGrid.cover, node: <div /> },
    { ...albumGrid.title, node: sortable("name", t.albumName) },
    {
      ...albumGrid.count,
      node: shown.count && sortable("count", t.count, aligned),
    },
    {
      ...albumGrid.total,
      node: shown.total && sortable("total", t.total, aligned),
    },
  ];

  return <GridRowWrapper header columns={columns} />;
}
