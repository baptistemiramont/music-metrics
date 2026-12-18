import {
  CartesianGrid,
  DotItemDotProps,
  LineChart,
  Line as RLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { getLogoPoints } from "../../../services/curve";
import { DateWithPrecision } from "../../../services/stats";
import HoverReporter from "../HoverReporter";
import { axisProps, chartMargin, gridProps } from "../chartStyle";

interface LineProps<
  D extends { x: number; y: number; dateWithPrecision: DateWithPrecision },
> {
  data: D[];
  xFormat?: React.ComponentProps<typeof XAxis>["tickFormatter"];
  yFormat?: React.ComponentProps<typeof YAxis>["tickFormatter"];
  /** For the amounts. An average stays at the scale of its variations. */
  fromZero?: boolean;
  /** For a count, such as an age, whose axis has no fraction. */
  integers?: boolean;
  highlighted: D | undefined;
  onHover: (x: number | undefined) => void;
}

export default function Line<
  D extends { x: number; y: number; dateWithPrecision: DateWithPrecision },
>({
  data,
  xFormat,
  yFormat,
  fromZero,
  integers,
  highlighted,
  onHover,
}: LineProps<D>) {
  const logoPoints = getLogoPoints(data.map((item) => item.y));

  const renderDot = ({ key, cx, cy, index }: DotItemDotProps) => {
    if (cx === undefined || cy === undefined) {
      return <g key={key} />;
    }
    if (data[index] === highlighted) {
      return (
        <g key={key}>
          <circle cx={cx} cy={cy} r={9.5} fill="var(--background)" />
          <circle
            cx={cx}
            cy={cy}
            r={5.5}
            fill="var(--dot)"
            stroke="var(--primary)"
            strokeWidth={4}
          />
        </g>
      );
    }
    if (logoPoints.includes(index)) {
      return (
        <circle
          key={key}
          cx={cx}
          cy={cy}
          r={4.5}
          fill="var(--dot)"
          stroke="var(--dot-ring)"
          strokeWidth={2.5}
        />
      );
    }
    return <g key={key} />;
  };

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={chartMargin}>
        <CartesianGrid {...gridProps} />
        <XAxis
          {...axisProps}
          name="X"
          dataKey="x"
          tickFormatter={xFormat}
          padding={{ left: 20, right: 20 }}
        />
        <YAxis
          {...axisProps}
          domain={fromZero ? [0, "auto"] : ["dataMin", "dataMax"]}
          tickFormatter={yFormat}
          allowDecimals={!integers}
          width="auto"
        />
        <Tooltip content={() => null} cursor={false} />
        <RLine
          connectNulls
          type="monotone"
          dataKey="y"
          stroke="var(--primary)"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          dot={renderDot}
          activeDot={false}
        />
        <HoverReporter onHover={onHover} />
      </LineChart>
    </ResponsiveContainer>
  );
}
