import { api } from "../../services/apis/api";
import StatsWrapper from "../../components/StatsWrapper";
import ArtistStats from "./ArtistStats";

export default function ArtistStatsWrapper() {
  return (
    <StatsWrapper
      getStats={api.getArtistStats}
      size="normal"
      neverListenedMessage="You never listened to this artist, might be someone else registered">
      {(stats, id) => <ArtistStats artistId={id} stats={stats} />}
    </StatsWrapper>
  );
}
