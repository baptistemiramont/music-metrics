import ChartValue from "../../../components/ChartCard/ChartValue";
import Bar from "../../../components/charts/Bar";
import { useHighlight } from "../../../components/charts/useHighlight";
import { ArtistWeeks, Era } from "../../../services/apis/artists";
import { DateFormatter } from "../../../services/date";
import { formatCompactNumber } from "../../../services/numbers";
import { startsEra, weekRows } from "../../../services/timeline";
import Scroll from "./Scroll";
import { divesText, texts } from "./texts";
import s from "./index.module.css";

interface WeeksChartProps {
  weeks: ArtistWeeks;
  eras: Era[];
  artistName: string;
}

// The artist's plays of each week, its deep dives brighter. Always plays, as
// the deep dives are made of plays.
export default function WeeksChart({
  weeks,
  eras,
  artistName,
}: WeeksChartProps) {
  const t = texts();
  const rows = weekRows(weeks);
  const note = startsEra(weeks.dives[0], eras)
    ? t.eraStart(artistName)
    : undefined;
  const { highlighted, onHover } = useHighlight(rows);
  const [year, month, day] = weeks.firstWeek.split("-").map(Number);
  const weekStart = (x: number) => new Date(year!, month! - 1, day! + 7 * x);

  return (
    <div className={s.body}>
      <div className={s.head}>
        <p className={s.note}>{divesText(weeks, note) ?? t.noDive}</p>
        {highlighted && (
          <ChartValue
            label={t.weeks.label(
              DateFormatter.toDayMonthYear(weekStart(highlighted.x)),
            )}
            value={t.weeks.value(highlighted.y)}
            detail={highlighted.dive && t.diveNames[highlighted.dive.kind]}
          />
        )}
      </div>
      <div className={s.chart}>
        <Scroll count={rows.length} barWidth={3}>
          <Bar
            data={rows}
            xFormat={(x: number) =>
              DateFormatter.toShortMonthStringYear(weekStart(x))
            }
            yFormat={formatCompactNumber}
            highlighted={highlighted}
            onHover={onHover}
            fillOf={(row) =>
              row.dive
                ? "var(--chart-soft)"
                : "color-mix(in srgb, var(--chart-soft) 35%, transparent)"
            }
          />
        </Scroll>
      </div>
    </div>
  );
}
