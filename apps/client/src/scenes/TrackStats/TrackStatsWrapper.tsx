import { api } from "../../services/apis/api";
import StatsWrapper from "../../components/StatsWrapper";
import SongStats from "./TrackStats";
import { texts } from "./texts";

export default function TrackStatsWrapper() {
  return (
    <StatsWrapper
      getStats={api.getTrackStats}
      size="big"
      neverListenedMessage={texts().wrapper.neverListened}>
      {(stats, id) => <SongStats trackId={id} stats={stats} />}
    </StatsWrapper>
  );
}
