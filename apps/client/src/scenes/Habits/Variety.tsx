import { useSelector } from "react-redux";
import ChartCard from "../../components/ChartCard";
import BarAndLines, { Series } from "../../components/charts/BarAndLines";
import LoadingImplementedChart from "../../components/ImplementedCharts/LoadingImplementedChart";
import Tooltip from "../../components/Tooltip";
import SeriesValue from "../../components/Tooltip/SeriesValue";
import { VarietyStep } from "../../services/apis/habits";
import { getColor } from "../../services/colors";
import { formatCompactNumber, formatNumber } from "../../services/numbers";
import { selectRawIntervalDetail } from "../../services/redux/modules/user/selector";
import {
  buildXYDataObjSpread,
  DefaultGraphItem,
  formatDateWithPrecisionToString,
  useFormatXAxis,
} from "../../services/stats";
import { DateId } from "../../services/types";
import { SeriesLegend } from "./Legends";
import { texts } from "./texts";
import s from "./index.module.css";

interface VarietyProps {
  // Null while they load
  steps: VarietyStep[] | null;
}

// The listens of each step of the period in bars, and the different songs and
// artists they went to in lines. In listens whatever the account measures: a
// number of songs has no time.
export default function Variety({ steps }: VarietyProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const t = texts().variety;
  const bar: Series = {
    key: "listens",
    name: t.listens,
    color: "color-mix(in srgb, var(--text-grey) 30%, transparent)",
  };
  const lines: Series[] = [
    { key: "songs", name: t.songs, color: getColor(0) },
    { key: "artists", name: t.artists, color: getColor(1) },
  ];
  const data = buildXYDataObjSpread(
    (steps ?? []).filter(
      (step): step is VarietyStep & { _id: DateId } => step._id !== null,
    ),
    [bar, ...lines].map(({ key }) => key),
    interval.start,
    interval.end,
  ) as (DefaultGraphItem & Omit<VarietyStep, "_id">)[];
  const formatX = useFormatXAxis(data);

  if (steps === null) {
    return <LoadingImplementedChart title={t.title} className={s.chart} />;
  }

  return (
    <ChartCard
      title={t.title}
      info={t.info}
      className={s.chart}
      right={<SeriesLegend series={[bar, ...lines]} />}>
      <BarAndLines
        data={data}
        bar={bar}
        lines={lines}
        xFormat={formatX}
        yFormat={formatCompactNumber}
        customTooltip={
          <Tooltip<typeof data>
            title={(_, step) =>
              formatDateWithPrecisionToString(step.dateWithPrecision)
            }
            value={(_, value, root) => (
              <SeriesValue
                color={root.color}
                name={root.name}
                value={formatNumber(value)}
              />
            )}
          />
        }
      />
    </ChartCard>
  );
}
