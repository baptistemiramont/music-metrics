import React from "react";
import {
  BarChart,
  CartesianGrid,
  XAxis,
  Bar as RBar,
  Tooltip,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import { ContentType } from "recharts/types/component/Tooltip";
import { getColor, sortSeriesByWeight } from "../../../services/colors";
import { axisProps, chartMargin, gridProps } from "../chartStyle";

export interface StackedBarProps {
  data: ({ x: number | string } & { [o: string]: number })[];
  customXTick?: React.ComponentProps<typeof XAxis>["tick"];
  xFormat?: React.ComponentProps<typeof XAxis>["tickFormatter"];
  yFormat?: React.ComponentProps<typeof YAxis>["tickFormatter"];
  customTooltip?: ContentType<any, any>;
  // The series from the bottom up, in this order, rather than every key of
  // the data by its weight
  keys?: string[];
  // The top of the axis, such as 100 for shares that add up to it, whatever
  // their rounding
  yMax?: number;
  // For a count, whose axis has no fraction
  integers?: boolean;
}

export default function Bar({
  data,
  xFormat,
  yFormat,
  customXTick,
  customTooltip,
  keys,
  yMax,
  integers,
}: StackedBarProps) {
  const allKeys = data.reduce<Set<string>>((acc, curr) => {
    Object.keys(curr)
      .filter((key) => key !== "x")
      .forEach((key) => acc.add(key));
    return acc;
  }, new Set());

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={chartMargin} barCategoryGap="13%">
        <CartesianGrid {...gridProps} />
        <XAxis
          {...axisProps}
          dataKey="x"
          tickFormatter={xFormat}
          tick={customXTick ?? axisProps.tick}
        />
        <YAxis
          {...axisProps}
          tickFormatter={yFormat}
          width="auto"
          domain={yMax === undefined ? undefined : [0, yMax]}
          allowDataOverflow={yMax !== undefined}
          allowDecimals={!integers}
        />
        {(keys ?? sortSeriesByWeight(Array.from(allKeys), data)).map(
          (k, index) => (
            <RBar
              key={k}
              stackId="only"
              dataKey={k}
              fill={getColor(index)}
              stroke="var(--background)"
              strokeWidth={1}
            />
          ),
        )}
        <Tooltip
          wrapperStyle={{ zIndex: 10 }}
          content={customTooltip}
          cursor={{ fill: "var(--hover)" }}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
