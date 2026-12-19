import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ContentType } from "recharts/types/component/Tooltip";
import { axisProps, chartMargin, gridProps } from "../chartStyle";

// A series of the chart, by its key in the data
export interface Series {
  key: string;
  name: string;
  color: string;
}

interface BarAndLinesProps<D extends { x: number }> {
  data: D[];
  // In bars, under the lines
  bar: Series;
  lines: Series[];
  xFormat?: React.ComponentProps<typeof XAxis>["tickFormatter"];
  yFormat?: React.ComponentProps<typeof YAxis>["tickFormatter"];
  customTooltip?: ContentType<any, any>;
}

// A series in bars and others in lines over them, all of counts on the same
// axis from zero
export default function BarAndLines<D extends { x: number }>({
  data,
  bar,
  lines,
  xFormat,
  yFormat,
  customTooltip,
}: BarAndLinesProps<D>) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={chartMargin}>
        <CartesianGrid {...gridProps} />
        <XAxis {...axisProps} dataKey="x" tickFormatter={xFormat} />
        <YAxis
          {...axisProps}
          tickFormatter={yFormat}
          allowDecimals={false}
          width="auto"
        />
        <Bar
          dataKey={bar.key}
          name={bar.name}
          fill={bar.color}
          radius={[4, 4, 0, 0]}
          maxBarSize={32}
        />
        {lines.map(({ key, name, color }) => (
          <Line
            key={key}
            dataKey={key}
            name={name}
            type="monotone"
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
            dot={false}
            activeDot={{ r: 4, fill: color, stroke: "var(--background)" }}
          />
        ))}
        <Tooltip
          wrapperStyle={{ zIndex: 10 }}
          content={customTooltip}
          cursor={{ fill: "var(--hover)" }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
