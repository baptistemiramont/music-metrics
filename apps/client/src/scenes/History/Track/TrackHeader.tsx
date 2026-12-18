import Text from "../../../components/Text";
import { GridRowWrapper } from "../../../components/Grid";
import { sortableBy } from "../../../components/SortableColumn";
import { useMobile } from "../../../services/hooks/hooks";
import { historyColumns, Sorting } from "../../../services/listOrder";
import { texts } from "../texts";
import { trackGrid } from "./TrackGrid";

type Column = keyof typeof historyColumns;

interface TrackHeaderProps {
  sorting: Sorting<Column>;
  onSort: (column: Column) => void;
}

export default function TrackHeader({ sorting, onSort }: TrackHeaderProps) {
  const [isMobile, isTablet] = useMobile();

  if (isMobile) {
    return null;
  }

  const sortable = sortableBy(sorting, onSort);
  const t = texts().columns;

  const columns = [
    { ...trackGrid.cover, node: <div /> },
    { ...trackGrid.title, node: <Text size="normal">{t.title}</Text> },
    {
      ...trackGrid.album,
      node: !isTablet && <Text size="normal">{t.albumName}</Text>,
    },
    { ...trackGrid.duration, node: sortable("duration", t.duration) },
    { ...trackGrid.listened(isMobile), node: sortable("date", t.listenedAt) },
    { ...trackGrid.option, node: <div className="center" /> },
  ];

  return <GridRowWrapper header columns={columns} />;
}
