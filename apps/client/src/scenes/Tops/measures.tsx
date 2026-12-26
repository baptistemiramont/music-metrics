import { useSelector } from "react-redux";
import { TopItemMeasures } from "@music-metrics/contract";
import ValueWithShare from "../../components/ValueWithShare";
import { useMobile } from "../../services/hooks/hooks";
import { formatNumber } from "../../services/numbers";
import { selectStatMeasurement } from "../../services/redux/modules/user/selector";
import { msToDuration } from "../../services/stats";
import { texts } from "../../services/texts";
import { barOf } from "../../services/topBar";
import { commonUnits } from "../../components/Grid/commonUnits";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

// In whole hours, in minutes under an hour, for the narrow column of a phone
function shortTime(ms: number) {
  const t = texts().duration;
  return ms < HOUR
    ? t.minutes(Math.floor(ms / MINUTE))
    : t.hours(Math.round(ms / HOUR));
}

// The columns of the listens and of the time of a top: the one the rank counts
// carries the bar, wider, and a phone only has room for it, right aligned
export function useMeasures() {
  const [isMobile] = useMobile();
  const rankedBy = useSelector(selectStatMeasurement);
  const byListens = rankedBy === "number";
  return {
    rankedBy,
    isMobile,
    shown: { count: !isMobile || byListens, total: !isMobile || !byListens },
    barred: { count: byListens, total: !byListens },
    units: {
      count: commonUnits.percentage(isMobile, byListens),
      total: commonUnits.percentage(isMobile, !byListens),
    },
    aligned: isMobile ? "right" : undefined,
  };
}

// The listens and the time of a row of a top
export function useMeasureCells(item: TopItemMeasures) {
  const { rankedBy, isMobile, shown, barred } = useMeasures();
  const bar = barOf(item, rankedBy);

  return {
    count: shown.count && (
      <ValueWithShare
        value={formatNumber(item.count)}
        share={item.count / item.total_count}
        bar={barred.count ? bar : undefined}
      />
    ),
    total: shown.total && (
      <ValueWithShare
        value={
          isMobile
            ? shortTime(item.duration_ms)
            : msToDuration(item.duration_ms)
        }
        share={item.duration_ms / item.total_duration_ms}
        bar={barred.total ? bar : undefined}
      />
    ),
  };
}
