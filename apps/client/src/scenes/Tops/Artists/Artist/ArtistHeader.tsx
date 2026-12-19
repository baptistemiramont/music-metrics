import { useMobile } from "../../../../services/hooks/hooks";
import { GridRowWrapper } from "../../../../components/Grid";
import { sortableBy } from "../../../../components/SortableColumn";
import { Sorting, topArtistColumns } from "../../../../services/listOrder";
import { useMeasures } from "../../measures";
import { texts } from "../../texts";
import { useArtistGrid } from "./ArtistGrid";

type Column = keyof typeof topArtistColumns;

interface ArtistHeaderProps {
  sorting: Sorting<Column>;
  onSort: (column: Column) => void;
}

export default function ArtistHeader({ sorting, onSort }: ArtistHeaderProps) {
  const [, isTablet] = useMobile();
  const artistGrid = useArtistGrid();

  const { shown, aligned } = useMeasures();
  const sortable = sortableBy(sorting, onSort);
  const t = texts().columns;

  const columns = [
    { ...artistGrid.rank, node: sortable("rank", "#") },
    { ...artistGrid.cover, node: <div /> },
    { ...artistGrid.title, node: sortable("name", t.artistName) },
    { ...artistGrid.genres, node: !isTablet && sortable("genres", t.genres) },
    {
      ...artistGrid.count,
      node: shown.count && sortable("count", t.count, aligned),
    },
    {
      ...artistGrid.total,
      node: shown.total && sortable("total", t.total, aligned),
    },
  ];

  return <GridRowWrapper header columns={columns} />;
}
