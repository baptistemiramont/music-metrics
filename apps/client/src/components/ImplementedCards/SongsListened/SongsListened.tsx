import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { formatNumber } from "../../../services/numbers";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import { getLastPeriod } from "../../../services/stats";
import { Timesplit } from "../../../services/types";
import KeyNumber from "../KeyNumber";
import { ImplementedCardProps } from "../types";

interface SongsListenedProps extends ImplementedCardProps {}

export default function SongsListened({ className }: SongsListenedProps) {
  const { interval, unit } = useSelector(selectRawIntervalDetail);
  const result = useAPI(
    api.songsPer,
    interval.start,
    interval.end,
    Timesplit.all,
  );
  const lastPeriod = getLastPeriod(interval.start, interval.end);
  const resultOld = useAPI(
    api.songsPer,
    lastPeriod.start,
    lastPeriod.end,
    Timesplit.all,
  );

  return (
    <KeyNumber
      vivid
      title="Songs listened"
      className={className}
      value={result && (result[0]?.count ?? 0)}
      previous={{ value: resultOld && (resultOld[0]?.count ?? 0), unit }}
      legend={`${formatNumber(result?.[0]?.differents ?? 0)} different`}
    />
  );
}
