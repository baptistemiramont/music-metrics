import Text from "../../../../components/Text";
import { GridRowWrapper } from "../../../../components/Grid";
import { useAlbumGrid } from "./AlbumGrid";
import { useMobile } from "../../../../services/hooks/hooks";

export default function AlbumHeader() {
  const [isMobile] = useMobile();
  const albumGrid = useAlbumGrid();

  const columns = [
    { ...albumGrid.rank, node: <div /> },
    { ...albumGrid.cover, node: <div /> },
    { ...albumGrid.title, node: <Text size="normal">Album name</Text> },
    {
      ...albumGrid.count,
      node: (
        <Text size="normal" className={isMobile ? "right" : undefined}>
          Count
        </Text>
      ),
    },
    {
      ...albumGrid.total,
      node: !isMobile && <Text size="normal">Total</Text>,
    },
  ];

  return <GridRowWrapper header columns={columns} />;
}
