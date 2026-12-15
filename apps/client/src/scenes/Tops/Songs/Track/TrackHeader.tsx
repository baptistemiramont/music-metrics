import Text from "../../../../components/Text";
import { useMobile } from "../../../../services/hooks/hooks";
import { GridRowWrapper } from "../../../../components/Grid";
import { useTrackGrid } from "./TrackGrid";

export default function TrackHeader() {
  const [isMobile, isTablet] = useMobile();

  const trackGrid = useTrackGrid();

  const columns = [
    { ...trackGrid.rank, node: <div /> },
    { ...trackGrid.cover, node: <div aria-label="cover" /> },
    {
      ...trackGrid.title,
      node: (
        <Text element="div" size="normal">
          Title
        </Text>
      ),
    },
    {
      ...trackGrid.album,
      node: !isTablet && (
        <Text element="div" size="normal">
          Album name
        </Text>
      ),
    },
    {
      ...trackGrid.duration,
      node: !isMobile && (
        <Text element="div" size="normal">
          Duration
        </Text>
      ),
    },
    {
      ...trackGrid.count,
      node: (
        <Text
          element="div"
          size="normal"
          className={isMobile ? "right" : undefined}>
          Count
        </Text>
      ),
    },
    {
      ...trackGrid.total,
      node: !isMobile && (
        <Text element="div" size="normal">
          Total
        </Text>
      ),
    },
    {
      ...trackGrid.options,
      node: !isMobile && <div aria-label="option-menu" />,
    },
  ];

  return <GridRowWrapper header columns={columns} />;
}
