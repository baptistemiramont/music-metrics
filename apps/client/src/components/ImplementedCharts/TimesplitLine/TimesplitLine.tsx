import { useSelector } from "react-redux";
import { DateId, Timesplit } from "@music-metrics/contract";
import { useAPI } from "../../../services/hooks/hooks";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import {
  buildXYData,
  formatDateWithPrecisionToString,
  useFormatXAxis,
} from "../../../services/stats";
import ChartCard from "../../ChartCard";
import ChartValue from "../../ChartCard/ChartValue";
import Line from "../../charts/Line";
import { useHighlight } from "../../charts/useHighlight";
import LoadingImplementedChart from "../LoadingImplementedChart";
import { ImplementedChartProps } from "../types";

interface TimesplitLineProps<R> extends ImplementedChartProps {
  title: string;
  // The statistic of each slice of the period, as the server gives it.
  request: (
    start: Date,
    end: Date,
    timeSplit: Timesplit,
  ) => Promise<{ data: R[] }>;
  // The point a slice puts on the line.
  y: (row: R) => number;
  // The highlighted point, as written next to the title.
  highlightFormat: (y: number) => string;
  yFormat?: (y: number) => string;
  // For the amounts. An average stays at the scale of its variations.
  fromZero?: boolean;
  // Leaves out of the line the slices the server has nothing for, instead of
  // putting them at 0.
  doNotFillData?: boolean;
}

// A statistic of the listens over the period, one point for each of its
// slices.
export default function TimesplitLine<R extends { _id: DateId | null }>({
  className,
  title,
  request,
  y,
  highlightFormat,
  yFormat,
  fromZero,
  doNotFillData,
}: TimesplitLineProps<R>) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const result = useAPI(
    request,
    interval.start,
    interval.end,
    interval.timesplit,
  );

  const data = buildXYData(
    result?.map((r) => ({ _id: r._id as DateId, value: y(r) })) ?? [],
    interval.start,
    interval.end,
    doNotFillData,
  );

  const formatX = useFormatXAxis(data);
  const { highlighted, onHover } = useHighlight(data);

  if (!result) {
    return <LoadingImplementedChart title={title} className={className} />;
  }

  return (
    <ChartCard
      title={title}
      className={className}
      right={
        highlighted && (
          <ChartValue
            label={formatDateWithPrecisionToString(
              highlighted.dateWithPrecision,
            )}
            value={highlightFormat(highlighted.y)}
          />
        )
      }>
      <Line
        data={data}
        xFormat={formatX}
        yFormat={yFormat}
        fromZero={fromZero}
        highlighted={highlighted}
        onHover={onHover}
      />
    </ChartCard>
  );
}
