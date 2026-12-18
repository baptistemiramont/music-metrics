import { api } from "../../services/apis/api";
import StatsWrapper from "../../components/StatsWrapper";
import ArtistStats from "./ArtistStats";
import { texts } from "./texts";

export default function ArtistStatsWrapper() {
  return (
    <StatsWrapper
      getStats={api.getArtistStats}
      size="normal"
      neverListenedMessage={texts().stats.neverListened}>
      {(stats, id) => <ArtistStats artistId={id} stats={stats} />}
    </StatsWrapper>
  );
}
