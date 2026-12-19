import { ReferenceArea } from "recharts";
import ChartValue from "../../../components/ChartCard/ChartValue";
import Bar from "../../../components/charts/Bar";
import { useHighlight } from "../../../components/charts/useHighlight";
import { Timeline } from "../../../services/apis/artists";
import { formatCompactNumber } from "../../../services/numbers";
import { Measure, monthRows } from "../../../services/timeline";
import { Story } from "./story";
import { shortMonth, texts } from "./texts";
import s from "./index.module.css";

interface MonthsChartProps {
  timeline: Timeline;
  story: Story["months"];
  measure: Measure;
}

// The plays or minutes of each month, the eras of an artist or the hooks of a
// song as bands behind them: the whole history in the width, even on phones,
// the axis leaving out the months it has no room for
export default function MonthsChart({
  timeline,
  story,
  measure,
}: MonthsChartProps) {
  const rows = monthRows(timeline, measure);
  const { highlighted, onHover } = useHighlight(rows);
  const bands = story.bands.flatMap((band) => {
    const from = rows.findIndex((row) => row.month === band.from);
    const to = rows.findIndex((row) => row.month === band.to);
    return from >= 0 && to >= 0 ? [{ from, to }] : [];
  });
  const inBand = (x: number) =>
    bands.some((band) => x >= band.from && x <= band.to);
  const t = texts().months;

  return (
    <div className={s.body}>
      <div className={s.head}>
        <p className={s.note}>{story.note}</p>
        {highlighted && (
          <ChartValue
            label={shortMonth(highlighted.month)}
            value={t.value(highlighted.y, measure)}
            detail={t.detail(
              highlighted.share,
              inBand(highlighted.x) ? story.inBand : undefined,
            )}
          />
        )}
      </div>
      <div className={s.chart}>
        <Bar
          data={rows}
          xFormat={(x: number) => {
            const row = rows[x];
            return row ? shortMonth(row.month) : "";
          }}
          yFormat={formatCompactNumber}
          xTickGap={16}
          highlighted={highlighted}
          onHover={onHover}>
          {bands.map((band) => (
            <ReferenceArea
              key={band.from}
              x1={band.from}
              x2={band.to}
              fill="color-mix(in srgb, var(--primary) 14%, transparent)"
            />
          ))}
        </Bar>
      </div>
    </div>
  );
}
