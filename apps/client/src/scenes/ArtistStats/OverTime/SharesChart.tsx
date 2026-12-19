import { CSSProperties } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartValue from "../../../components/ChartCard/ChartValue";
import HoverReporter from "../../../components/charts/HoverReporter";
import { useHighlight } from "../../../components/charts/useHighlight";
import {
  axisProps,
  chartMargin,
  gridProps,
} from "../../../components/charts/chartStyle";
import { TimelineCount } from "../../../services/apis/artists";
import { formatPercent } from "../../../services/numbers";
import { Measure, shares } from "../../../services/timeline";
import { texts } from "./texts";
import s from "./index.module.css";

const USUAL_FILL = "color-mix(in srgb, var(--text-grey) 45%, transparent)";

interface SharesChartProps {
  // What the item is called beside all the listening: "This artist"
  itemName: string;
  keys: number[];
  item: TimelineCount<number>[];
  overall: TimelineCount<number>[];
  measure: Measure;
  format: (key: number) => string;
}

// The share of each weekday or hour in the listening of an artist, a song or
// an album, beside the share in all the listening of the same months: what
// sets it apart
export default function SharesChart({
  itemName,
  keys,
  item,
  overall,
  measure,
  format,
}: SharesChartProps) {
  const data = shares(keys, item, overall, measure);
  const { highlighted, onHover } = useHighlight(data);
  const t = texts().shares;

  return (
    <div className={s.body}>
      <div className={s.head}>
        <div className={s.legend}>
          <span
            className={s.note}
            style={{ "--dot": "var(--chart-soft)" } as CSSProperties}>
            {itemName}
          </span>
          <span
            className={s.note}
            style={{ "--dot": USUAL_FILL } as CSSProperties}>
            {t.all}
          </span>
        </div>
        {highlighted && (
          <ChartValue
            label={format(highlighted.x)}
            value={formatPercent(highlighted.y)}
            detail={t.detail(formatPercent(highlighted.usual))}
          />
        )}
      </div>
      <div className={s.chart}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={chartMargin} barGap={2}>
            <CartesianGrid {...gridProps} />
            <XAxis {...axisProps} dataKey="x" tickFormatter={format} />
            <YAxis {...axisProps} tickFormatter={formatPercent} width="auto" />
            <Tooltip content={() => null} cursor={{ fill: "var(--hover)" }} />
            <Bar dataKey="y" radius={[6, 6, 0, 0]}>
              {data.map((row) => (
                <Cell
                  key={row.x}
                  fill={
                    row === highlighted ? "var(--primary)" : "var(--chart-soft)"
                  }
                />
              ))}
            </Bar>
            <Bar dataKey="usual" radius={[6, 6, 0, 0]} fill={USUAL_FILL} />
            <HoverReporter onHover={onHover} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
