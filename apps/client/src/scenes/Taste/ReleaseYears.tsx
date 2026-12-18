import { ReferenceLine } from "recharts";
import ChartCard from "../../components/ChartCard";
import ChartValue from "../../components/ChartCard/ChartValue";
import Bar from "../../components/charts/Bar";
import { useHighlight } from "../../components/charts/useHighlight";
import LoadingImplementedChart from "../../components/ImplementedCharts/LoadingImplementedChart";
import { ReleaseYear } from "../../services/apis/taste";
import { formatCompactNumber, formatNumber } from "../../services/numbers";
import { everyYear, medianYear } from "../../services/taste";
import { Measure } from "../../services/timeline";
import s from "./index.module.css";

interface ReleaseYearsProps {
  // Null while they load
  years: ReleaseYear[] | null;
  measure: Measure;
}

const TITLE = "Release years";

// The listens of the period by the year their song first came out, with the
// median release year
export default function ReleaseYears({ years, measure }: ReleaseYearsProps) {
  const data = everyYear(years ?? [], measure);
  const { highlighted, onHover } = useHighlight(data);

  if (years === null) {
    return <LoadingImplementedChart title={TITLE} className={s.chart} />;
  }

  const median = medianYear(years, measure);
  const unit = measure === "number" ? "listens" : "min";

  return (
    <ChartCard
      title={TITLE}
      className={s.chart}
      right={
        highlighted && (
          <ChartValue
            label={String(highlighted.x)}
            value={`${formatNumber(highlighted.y)} ${unit}`}
            detail={highlighted.x === median ? "median" : undefined}
          />
        )
      }>
      <Bar
        data={data}
        xFormat={String}
        yFormat={formatCompactNumber}
        xTickGap={16}
        highlighted={highlighted}
        onHover={onHover}>
        {median !== undefined && (
          <ReferenceLine
            x={median}
            stroke="var(--text-grey)"
            strokeDasharray="4 4"
            label={{
              value: `Median ${median}`,
              position: "insideTopRight",
              fill: "var(--text-grey)",
              fontSize: 12,
            }}
          />
        )}
      </Bar>
    </ChartCard>
  );
}
