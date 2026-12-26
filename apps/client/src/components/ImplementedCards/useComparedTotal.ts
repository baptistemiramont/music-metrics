import { useSelector } from "react-redux";
import { Timesplit } from "@music-metrics/contract";
import { useAPI } from "../../services/hooks/hooks";
import { previousPeriodOf } from "../../services/previousPeriod";
import { selectRawIntervalDetail } from "../../services/redux/modules/user/selector";

// A total of the period the statistics cover and the same total of its
// Previous period, as a key number shows them: each null while it loads
export function useComparedTotal<D>(
  call: (
    start: Date,
    end: Date,
    timeSplit: Timesplit,
  ) => Promise<{ data: D[] }>,
  totalOf: (answer: D) => number,
) {
  const { interval, unit } = useSelector(selectRawIntervalDetail);
  const previousPeriod = previousPeriodOf(interval, unit);
  const now = useAPI(call, interval.start, interval.end, Timesplit.all);
  const before = useAPI(
    call,
    previousPeriod.start,
    previousPeriod.end,
    Timesplit.all,
  );
  // A period without a listen is answered without a row
  const total = (answer: D[] | null) =>
    answer && (answer[0] ? totalOf(answer[0]) : 0);
  return { value: total(now), previous: { value: total(before), unit } };
}
