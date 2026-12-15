import Text from "../../../components/Text";
import { GridRowWrapper } from "../../../components/Grid";
import { useMobile } from "../../../services/hooks/hooks";
import { trackGrid } from "./TrackGrid";

export default function TrackHeader() {
  const [isMobile, isTablet] = useMobile();

  if (isMobile) {
    return null;
  }

  const columns = [
    { ...trackGrid.cover, node: <div /> },
    { ...trackGrid.title, node: <Text size="normal">Title</Text> },
    {
      ...trackGrid.album,
      node: !isTablet && <Text size="normal">Album name</Text>,
    },
    {
      ...trackGrid.duration,
      node: <Text size="normal">Duration</Text>,
    },
    {
      ...trackGrid.listened(isMobile),
      node: <Text size="normal">Listened at</Text>,
    },
    { ...trackGrid.option, node: <div className="center" /> },
  ];

  return <GridRowWrapper header columns={columns} />;
}
