import { useSelector } from "react-redux";
import ChartCard from "../../components/ChartCard";
import ChartValue from "../../components/ChartCard/ChartValue";
import Line from "../../components/charts/Line";
import { useHighlight } from "../../components/charts/useHighlight";
import LoadingImplementedChart from "../../components/ImplementedCharts/LoadingImplementedChart";
import { ExplorationStep } from "../../services/apis/discoveries";
import { Listened } from "../../services/apis/recap";
import { formatPercent } from "../../services/numbers";
import { selectRawIntervalDetail } from "../../services/redux/modules/user/selector";
import {
  buildXYDataObjSpread,
  DefaultGraphItem,
  formatDateWithPrecisionToString,
  useFormatXAxis,
} from "../../services/stats";
import { Measure } from "../../services/timeline";
import { measuredOf } from "../Habits/texts";
import { rankedValue } from "../Recap/texts";
import { texts } from "./texts";
import s from "./index.module.css";

interface ExplorationProps {
  // Null while they load
  steps: ExplorationStep[] | null;
  measure: Measure;
}

// The share of the listening of each step of the period that went to songs
// first heard in it, the steps without a listen left out
export default function Exploration({ steps, measure }: ExplorationProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const t = texts().exploration;
  const shares = (steps ?? []).flatMap(({ _id, listened, newListened }) => {
    const whole = measuredOf(measure, listened);
    return _id && whole > 0
      ? [
          {
            _id,
            y: Math.round((100 * measuredOf(measure, newListened)) / whole),
            newListened,
          },
        ]
      : [];
  });
  // The shares, each at its step on the axis of the period
  const data = buildXYDataObjSpread(
    shares,
    ["y"],
    interval.start,
    interval.end,
    true,
  ) as (DefaultGraphItem & { y: number; newListened: Listened })[];
  const formatX = useFormatXAxis(data);
  const { highlighted, onHover } = useHighlight(data);

  if (steps === null) {
    return <LoadingImplementedChart title={t.title} className={s.chart} />;
  }

  return (
    <ChartCard
      title={t.title}
      info={t.info}
      className={s.chart}
      right={
        highlighted && (
          <ChartValue
            label={formatDateWithPrecisionToString(
              highlighted.dateWithPrecision,
            )}
            value={formatPercent(highlighted.y)}
            detail={t.detail(
              rankedValue(
                measure,
                highlighted.newListened.listens,
                highlighted.newListened.durationMs,
              ),
            )}
          />
        )
      }>
      <Line
        data={data}
        xFormat={formatX}
        yFormat={(share: number) => formatPercent(share)}
        fromZero
        integers
        highlighted={highlighted}
        onHover={onHover}
      />
    </ChartCard>
  );
}
