import { useRef } from "react";
import clsx from "clsx";
import { ReferenceArea } from "recharts";
import ChartValue from "../../../components/ChartCard/ChartValue";
import Bar from "../../../components/charts/Bar";
import { useHighlight } from "../../../components/charts/useHighlight";
import { DateFormatter } from "../../../services/date";
import { useNavigate } from "../../../services/hooks/useNavigate";
import { Timeline } from "../../../services/apis/artists";
import { formatCompactNumber } from "../../../services/numbers";
import { Measure, monthRows } from "../../../services/timeline";
import { Story } from "./story";
import { texts } from "./texts";
import s from "./index.module.css";

// "YYYY-MM" as "Dec 2025", a month alone on the chart, in the format of the
// dates
const shortMonth = (month: string) => {
  const [year, number] = month.split("-").map(Number);
  return DateFormatter.toShortMonthStringYear(new Date(year!, number! - 1, 1));
};

interface MonthsChartProps {
  timeline: Timeline;
  story: Story["months"];
  measure: Measure;
  // The address of the listens of a month, "YYYY-MM"
  historyOf: (month: string) => string;
}

// The plays or minutes of each month, the eras of an artist or the hooks of a
// song as bands behind them: the whole history in the width, even on phones,
// the axis leaving out the months it has no room for. A click of the mouse or
// Enter opens the listens of the month hovered, a finger only shows its value.
export default function MonthsChart({
  timeline,
  story,
  measure,
  historyOf,
}: MonthsChartProps) {
  const rows = monthRows(timeline, measure);
  const { highlighted, hovered, onHover } = useHighlight(rows);
  const navigate = useNavigate();
  // The kind of pointer that pressed last
  const pointer = useRef("");
  const listened = hovered && hovered.y > 0 ? hovered : undefined;
  const open = () => listened && navigate(historyOf(listened.month));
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
      <div
        className={clsx(s.chart, listened && s.clickable)}
        onPointerDown={(event) => {
          pointer.current = event.pointerType;
        }}
        onClick={() => pointer.current === "mouse" && open()}
        onKeyDown={(event) => event.key === "Enter" && open()}>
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
