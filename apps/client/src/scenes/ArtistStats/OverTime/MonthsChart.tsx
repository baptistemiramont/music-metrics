import { ReferenceArea } from "recharts";
import ChartValue from "../../../components/ChartCard/ChartValue";
import Bar from "../../../components/charts/Bar";
import { useHighlight } from "../../../components/charts/useHighlight";
import { ArtistTimelineResponse } from "../../../services/apis/artists";
import { formatCompactNumber, formatNumber } from "../../../services/numbers";
import { Measure, monthRows } from "../../../services/timeline";
import Scroll from "./Scroll";
import { erasText, shortMonth } from "./texts";
import s from "./index.module.css";

interface MonthsChartProps {
  timeline: ArtistTimelineResponse;
  measure: Measure;
}

// The artist's plays or minutes of each month, its eras as bands behind them
export default function MonthsChart({ timeline, measure }: MonthsChartProps) {
  const rows = monthRows(timeline, measure);
  const { highlighted, onHover } = useHighlight(rows);
  const bands = timeline.eras.flatMap((era) => {
    const from = rows.findIndex((row) => row.month === era.from);
    const to = rows.findIndex((row) => row.month === era.to);
    return from >= 0 && to >= 0 ? [{ from, to }] : [];
  });
  const inEra = (x: number) =>
    bands.some((band) => x >= band.from && x <= band.to);
  const unit = measure === "number" ? "plays" : "min";

  return (
    <div className={s.body}>
      <div className={s.head}>
        <p className={s.note}>{erasText(timeline.eras, timeline.today)}</p>
        {highlighted && (
          <ChartValue
            label={shortMonth(highlighted.month)}
            value={`${formatNumber(highlighted.y)} ${unit}`}
            detail={`${highlighted.share}% of all your listening${inEra(highlighted.x) ? ", your era" : ""}`}
          />
        )}
      </div>
      <div className={s.chart}>
        <Scroll count={rows.length} barWidth={10}>
          <Bar
            data={rows}
            xFormat={(x: number) => {
              const row = rows[x];
              return row ? shortMonth(row.month) : "";
            }}
            yFormat={formatCompactNumber}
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
        </Scroll>
      </div>
    </div>
  );
}
