import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { formatCompactNumber, formatNumber } from "../../../services/numbers";
import {
  buildXYData,
  formatDateWithPrecisionToString,
  msToMinutes,
  useFormatXAxis,
} from "../../../services/stats";
import { DateId } from "../../../services/types";
import Line from "../../charts/Line";
import { useHighlight } from "../../charts/useHighlight";
import ChartCard from "../../ChartCard";
import ChartValue from "../../ChartCard/ChartValue";
import LoadingImplementedChart from "../LoadingImplementedChart";
import { ImplementedChartProps } from "../types";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";

interface TimeListenedPerProps extends ImplementedChartProps {}

export default function TimeListenedPer({ className }: TimeListenedPerProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const result = useAPI(
    api.timePer,
    interval.start,
    interval.end,
    interval.timesplit,
  );

  const data = buildXYData(
    result?.map((r) => ({
      _id: r._id as DateId,
      value: msToMinutes(r.count),
    })) ?? [],
    interval.start,
    interval.end,
  );

  const formatX = useFormatXAxis(data);
  const { highlighted, onHover } = useHighlight(data);

  if (!result) {
    return (
      <LoadingImplementedChart title="Time listened" className={className} />
    );
  }

  if (result.length > 0 && result[0]?._id == null) {
    return null;
  }

  return (
    <ChartCard
      title="Time listened"
      className={className}
      right={
        highlighted && (
          <ChartValue
            label={formatDateWithPrecisionToString(
              highlighted.dateWithPrecision,
            )}
            value={`${formatNumber(highlighted.y)} min`}
          />
        )
      }>
      <Line
        data={data}
        xFormat={formatX}
        yFormat={formatCompactNumber}
        fromZero
        highlighted={highlighted}
        onHover={onHover}
      />
    </ChartCard>
  );
}
