import { useMobile } from "../../../../services/hooks/hooks";
import { GridRowWrapper } from "../../../../components/Grid";
import { sortableBy } from "../../../../components/SortableColumn";
import { Sorting, topArtistColumns } from "../../../../services/listOrder";
import { texts } from "../../texts";
import { useArtistGrid } from "./ArtistGrid";

type Column = keyof typeof topArtistColumns;

interface ArtistHeaderProps {
  sorting: Sorting<Column>;
  onSort: (column: Column) => void;
}

export default function ArtistHeader({ sorting, onSort }: ArtistHeaderProps) {
  const [isMobile, isTablet] = useMobile();
  const artistGrid = useArtistGrid();

  const sortable = sortableBy(sorting, onSort);
  const t = texts().columns;

  const columns = [
    { ...artistGrid.rank, node: sortable("rank", "#") },
    { ...artistGrid.cover, node: <div /> },
    { ...artistGrid.title, node: sortable("name", t.artistName) },
    { ...artistGrid.genres, node: !isTablet && sortable("genres", t.genres) },
    {
      ...artistGrid.count,
      node: sortable("count", t.count, isMobile ? "right" : undefined),
    },
    { ...artistGrid.total, node: !isMobile && sortable("total", t.total) },
  ];

  return <GridRowWrapper header columns={columns} />;
}
