import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import { getLastPeriod } from "../../../services/stats";
import { Timesplit } from "../../../services/types";
import KeyNumber from "../KeyNumber";
import { ImplementedCardProps } from "../types";

interface ArtistsListenedProps extends ImplementedCardProps {}

export default function ArtistsListened({ className }: ArtistsListenedProps) {
  const { interval, unit } = useSelector(selectRawIntervalDetail);
  const result = useAPI(
    api.differentArtistsPer,
    interval.start,
    interval.end,
    Timesplit.all,
  );
  const lastPeriod = getLastPeriod(interval.start, interval.end);
  const resultOld = useAPI(
    api.differentArtistsPer,
    lastPeriod.start,
    lastPeriod.end,
    Timesplit.all,
  );

  return (
    <KeyNumber
      title="Artists listened"
      className={className}
      value={result && (result[0]?.differents ?? 0)}
      previous={{ value: resultOld && (resultOld[0]?.differents ?? 0), unit }}
      legend="different"
    />
  );
}
