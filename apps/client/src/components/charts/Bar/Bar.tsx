import {
  BarChart,
  BarShapeProps,
  CartesianGrid,
  XAxis,
  Bar as RBar,
  Rectangle,
  Tooltip,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import HoverReporter from "../HoverReporter";
import { axisProps, chartMargin, gridProps } from "../chartStyle";

interface BarProps<D extends { x: number; y: number }> {
  data: D[];
  customXTick?: React.ComponentProps<typeof XAxis>["tick"];
  xFormat?: React.ComponentProps<typeof XAxis>["tickFormatter"];
  yFormat?: React.ComponentProps<typeof YAxis>["tickFormatter"];
  // The least room between two labels of the x axis, the ones that would come
  // closer left out
  xTickGap?: number;
  highlighted: D | undefined;
  onHover: (x: number | undefined) => void;
  // The colour of a bar that is not highlighted
  fillOf?: (item: D) => string;
  // A click on the bar of this point, each bar clickable when given
  onSelect?: (item: D) => void;
  // Drawn behind the bars, such as the areas of a ReferenceArea
  children?: React.ReactNode;
}

export default function Bar<D extends { x: number; y: number }>({
  data,
  xFormat,
  yFormat,
  customXTick,
  xTickGap,
  highlighted,
  onHover,
  fillOf,
  onSelect,
  children,
}: BarProps<D>) {
  const renderBar = (props: BarShapeProps) => (
    <Rectangle
      {...props}
      radius={[6, 6, 0, 0]}
      fill={
        data[props.index] === highlighted
          ? "var(--primary)"
          : (fillOf?.(data[props.index]!) ?? "var(--chart-soft)")
      }
    />
  );

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        margin={chartMargin}
        barCategoryGap="13%"
        style={onSelect && { cursor: "pointer" }}
        // A tap moves the mouse right before it clicks: the move is taken in
        // at once, not at the next frame, for the click to know its bar
        throttledEvents={
          onSelect ? ["touchmove", "pointermove", "scroll", "wheel"] : undefined
        }
        onClick={
          onSelect &&
          (({ activeLabel }) => {
            const item = data.find(
              ({ x }) => String(x) === String(activeLabel),
            );
            if (item) {
              onSelect(item);
            }
          })
        }>
        <CartesianGrid {...gridProps} />
        <XAxis
          {...axisProps}
          dataKey="x"
          tickFormatter={xFormat}
          tick={customXTick ?? axisProps.tick}
          height={customXTick ? 46 : undefined}
          minTickGap={xTickGap}
        />
        <YAxis
          {...axisProps}
          dataKey="y"
          tickFormatter={yFormat}
          width="auto"
        />
        <Tooltip content={() => null} cursor={{ fill: "var(--hover)" }} />
        {children}
        <RBar dataKey="y" shape={renderBar} />
        <HoverReporter onHover={onHover} />
      </BarChart>
    </ResponsiveContainer>
  );
}
