import { api } from "../../services/apis/api";
import StatsWrapper from "../../components/StatsWrapper";
import SongStats from "./TrackStats";

export default function TrackStatsWrapper() {
  return (
    <StatsWrapper
      getStats={api.getTrackStats}
      size="big"
      neverListenedMessage="You never listened to this song, might be someone else registered">
      {(stats, id) => <SongStats trackId={id} stats={stats} />}
    </StatsWrapper>
  );
}
