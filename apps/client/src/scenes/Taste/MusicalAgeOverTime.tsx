import { useSelector } from "react-redux";
import ChartCard from "../../components/ChartCard";
import ChartValue from "../../components/ChartCard/ChartValue";
import Line from "../../components/charts/Line";
import { useHighlight } from "../../components/charts/useHighlight";
import LoadingImplementedChart from "../../components/ImplementedCharts/LoadingImplementedChart";
import { ReleaseYears } from "../../services/apis/taste";
import { selectRawIntervalDetail } from "../../services/redux/modules/user/selector";
import {
  buildXYDataObjSpread,
  DefaultGraphItem,
  formatDateWithPrecisionToString,
  useFormatXAxis,
} from "../../services/stats";
import { medianYear, musicalAge } from "../../services/taste";
import { Measure } from "../../services/timeline";
import { texts } from "./texts";
import s from "./index.module.css";

interface MusicalAgeOverTimeProps {
  // Null while they load
  steps: ReleaseYears[] | null;
  measure: Measure;
}

// The musical age of each step of the period, told in the year of the step.
// The steps without a listen of a known year are left out.
export default function MusicalAgeOverTime({
  steps,
  measure,
}: MusicalAgeOverTimeProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const t = texts().ageOverTime;
  const ages = (steps ?? []).flatMap(({ _id, years }) => {
    const median = medianYear(years, measure);
    return _id && median !== undefined
      ? [{ _id, y: musicalAge(median, _id.year), median }]
      : [];
  });
  // The ages, each at its step on the axis of the period
  const data = buildXYDataObjSpread(
    ages,
    ["y", "median"],
    interval.start,
    interval.end,
    true,
  ) as (DefaultGraphItem & { y: number; median: number })[];
  const formatX = useFormatXAxis(data);
  const { highlighted, onHover } = useHighlight(data);

  if (steps === null) {
    return <LoadingImplementedChart title={t.title} className={s.chart} />;
  }

  return (
    <ChartCard
      title={t.title}
      className={s.chart}
      right={
        highlighted && (
          <ChartValue
            label={formatDateWithPrecisionToString(
              highlighted.dateWithPrecision,
            )}
            value={t.age(highlighted.y)}
            detail={t.median(highlighted.median)}
          />
        )
      }>
      <Line
        data={data}
        xFormat={formatX}
        integers
        highlighted={highlighted}
        onHover={onHover}
      />
    </ChartCard>
  );
}
