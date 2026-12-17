import AlbumStats from "./AlbumStats";
import { api } from "../../services/apis/api";
import StatsWrapper from "../../components/StatsWrapper";

export default function AlbumStatsWrapper() {
  return (
    <StatsWrapper
      getStats={api.getAlbumStats}
      size="big"
      neverListenedMessage="You never listened to this album, might be someone else registered">
      {(stats) => <AlbumStats stats={stats} />}
    </StatsWrapper>
  );
}
