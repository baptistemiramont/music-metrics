import { useSelector } from "react-redux";
import ChartCard from "../../components/ChartCard";
import StackedBar from "../../components/charts/StackedBar";
import LoadingImplementedChart from "../../components/ImplementedCharts/LoadingImplementedChart";
import Tooltip from "../../components/Tooltip";
import { ValueFormatter } from "../../components/Tooltip/Tooltip";
import SeriesValue from "../../components/Tooltip/SeriesValue";
import { ReleaseYears } from "../../services/apis/taste";
import { getColor } from "../../services/colors";
import { formatPercent } from "../../services/numbers";
import { selectRawIntervalDetail } from "../../services/redux/modules/user/selector";
import {
  buildXYDataObjSpread,
  DefaultGraphItem,
  formatDateWithPrecisionToString,
  useFormatXAxis,
} from "../../services/stats";
import { decadesOverTime } from "../../services/taste";
import { Measure } from "../../services/timeline";
import { DateId } from "../../services/types";
import { texts } from "./texts";
import s from "./index.module.css";

interface DecadesOverTimeProps {
  // Null while they load
  steps: ReleaseYears[] | null;
  measure: Measure;
}

// The share of each step of the period that each decade of release takes.
// The steps without a listen of a known year are left out.
export default function DecadesOverTime({
  steps,
  measure,
}: DecadesOverTimeProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const t = texts().decades;
  const dated = (steps ?? []).filter(
    (step): step is ReleaseYears & { _id: DateId } => step._id !== null,
  );
  const { decades, shares } = decadesOverTime(
    dated.map(({ years }) => years),
    measure,
  );
  const data = buildXYDataObjSpread(
    dated.map(({ _id }, index) => ({ _id, ...shares[index] })),
    decades,
    interval.start,
    interval.end,
    true,
  );
  const formatX = useFormatXAxis(data);

  if (steps === null) {
    return <LoadingImplementedChart title={t.title} className={s.chart} />;
  }

  const title = (_: unknown, payload: DefaultGraphItem) =>
    formatDateWithPrecisionToString(payload.dateWithPrecision);
  const value: ValueFormatter<unknown[]> = (_, share, root) => (
    <SeriesValue
      color={root.color}
      name={String(root.dataKey)}
      value={formatPercent(share)}
    />
  );

  return (
    <ChartCard
      title={t.title}
      className={s.chart}
      right={
        // The decades in the order they stack, in the colours of their bars
        <ul className={s.legend}>
          {decades.map((name, index) => (
            <li key={name}>
              <span
                className={s.swatch}
                style={{ backgroundColor: getColor(index) }}
              />
              {name}
            </li>
          ))}
        </ul>
      }>
      <StackedBar
        data={data.map((item) => ({
          x: item.x,
          ...Object.fromEntries(decades.map((name) => [name, item[name] ?? 0])),
        }))}
        keys={decades}
        yMax={100}
        xFormat={formatX}
        yFormat={formatPercent}
        customTooltip={
          <Tooltip
            title={(coordinates) =>
              title(
                coordinates,
                data.find((item) => item.x === coordinates.x) ?? data[0]!,
              )
            }
            value={value}
          />
        }
      />
    </ChartCard>
  );
}
