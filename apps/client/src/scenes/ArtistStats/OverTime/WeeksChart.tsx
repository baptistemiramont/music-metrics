import ChartValue from "../../../components/ChartCard/ChartValue";
import Bar from "../../../components/charts/Bar";
import { useHighlight } from "../../../components/charts/useHighlight";
import { Weeks } from "../../../services/apis/artists";
import { DateFormatter } from "../../../services/date";
import { formatCompactNumber } from "../../../services/numbers";
import { weekRows } from "../../../services/timeline";
import Scroll from "./Scroll";
import { Story } from "./story";
import { texts } from "./texts";
import s from "./index.module.css";

interface WeeksChartProps {
  weeks: Weeks;
  story: Story["weeks"];
}

// The plays of each week, the deep dives of an artist or the hooks of a song
// brighter. Always plays, as both are made of plays.
export default function WeeksChart({ weeks, story }: WeeksChartProps) {
  const t = texts();
  const rows = weekRows(weeks, story.stretches);
  const { highlighted, onHover } = useHighlight(rows);
  const [year, month, day] = weeks.firstWeek.split("-").map(Number);
  const weekStart = (x: number) => new Date(year!, month! - 1, day! + 7 * x);

  return (
    <div className={s.body}>
      <div className={s.head}>
        <p className={s.note}>{story.note}</p>
        {highlighted && (
          <ChartValue
            label={t.weeks.label(
              DateFormatter.toDayMonthYear(weekStart(highlighted.x)),
            )}
            value={t.weeks.value(highlighted.y)}
            detail={highlighted.stretch?.name}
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
              row.stretch
                ? "var(--chart-soft)"
                : "color-mix(in srgb, var(--chart-soft) 35%, transparent)"
            }
          />
        </Scroll>
      </div>
    </div>
  );
}
