import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { formatNumber } from "../../../services/numbers";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import { getLastPeriod, msToMinutes } from "../../../services/stats";
import { Timesplit } from "../../../services/types";
import KeyNumber from "../KeyNumber";
import { texts } from "../texts";
import { ImplementedCardProps } from "../types";

interface TimeListenedProps extends ImplementedCardProps {}

export default function TimeListened({ className }: TimeListenedProps) {
  const { interval, unit } = useSelector(selectRawIntervalDetail);
  const result = useAPI(
    api.timePer,
    interval.start,
    interval.end,
    Timesplit.all,
  );
  const lastPeriod = getLastPeriod(interval.start, interval.end);
  const resultOld = useAPI(
    api.timePer,
    lastPeriod.start,
    lastPeriod.end,
    Timesplit.all,
  );
  const t = texts().timeListened;

  return (
    <KeyNumber
      title={t.title}
      className={className}
      value={result && (result[0]?.count ?? 0)}
      previous={{ value: resultOld && (resultOld[0]?.count ?? 0), unit }}
      format={(ms) => formatNumber(msToMinutes(ms))}
      legend={t.minutes}
    />
  );
}
