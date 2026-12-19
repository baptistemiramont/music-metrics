import { ReferenceLine } from "recharts";
import ChartCard from "../../components/ChartCard";
import ChartValue from "../../components/ChartCard/ChartValue";
import Bar from "../../components/charts/Bar";
import { useHighlight } from "../../components/charts/useHighlight";
import LoadingImplementedChart from "../../components/ImplementedCharts/LoadingImplementedChart";
import { ReleaseYear } from "../../services/apis/taste";
import { formatCompactNumber } from "../../services/numbers";
import { everyYear, medianYear } from "../../services/taste";
import { Measure } from "../../services/timeline";
import { texts } from "./texts";
import s from "./index.module.css";

interface ReleaseYearsProps {
  // Null while they load
  years: ReleaseYear[] | null;
  measure: Measure;
  // The year whose songs and albums are shown, if any
  opened: number | undefined;
  onOpen: (year: number) => void;
}

// The listens of the period by the year their song first came out, with the
// median release year. A click on a year shows its songs and albums.
export default function ReleaseYears({
  years,
  measure,
  opened,
  onOpen,
}: ReleaseYearsProps) {
  const data = everyYear(years ?? [], measure);
  const { highlighted, onHover } = useHighlight(data);
  const t = texts().releaseYears;

  if (years === null) {
    return <LoadingImplementedChart title={t.title} className={s.chart} />;
  }

  const median = medianYear(years, measure);

  return (
    <ChartCard
      title={t.title}
      className={s.chart}
      info={t.hint}
      right={
        highlighted && (
          <ChartValue
            label={String(highlighted.x)}
            value={t.value(highlighted.y, measure)}
            detail={highlighted.x === median ? t.median : undefined}
          />
        )
      }>
      <Bar
        data={data}
        xFormat={String}
        yFormat={formatCompactNumber}
        xTickGap={16}
        highlighted={highlighted}
        onHover={onHover}
        fillOf={(item) =>
          item.x === opened ? "var(--primary)" : "var(--chart-soft)"
        }
        // A year nothing was listened from has nothing to show
        onSelect={(item) => item.y > 0 && onOpen(item.x)}>
        {median !== undefined && (
          <ReferenceLine
            x={median}
            stroke="var(--text-grey)"
            strokeDasharray="4 4"
            label={{
              value: t.medianLine(median),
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
