import AlbumStats from "./AlbumStats";
import { api } from "../../services/apis/api";
import StatsWrapper from "../../components/StatsWrapper";
import { texts } from "./texts";

export default function AlbumStatsWrapper() {
  return (
    <StatsWrapper
      getStats={api.getAlbumStats}
      size="big"
      neverListenedMessage={texts().wrapper.neverListened}>
      {(stats) => <AlbumStats stats={stats} />}
    </StatsWrapper>
  );
}
