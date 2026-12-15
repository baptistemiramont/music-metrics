import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { formatCompactNumber, formatNumber } from "../../../services/numbers";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import {
  buildXYData,
  formatDateWithPrecisionToString,
  useFormatXAxis,
} from "../../../services/stats";
import { DateId } from "../../../services/types";
import ChartCard from "../../ChartCard";
import ChartValue from "../../ChartCard/ChartValue";
import Line from "../../charts/Line";
import { useHighlight } from "../../charts/useHighlight";
import LoadingImplementedChart from "../LoadingImplementedChart";
import { ImplementedChartProps } from "../types";

interface DifferentArtistsListenedPerProps extends ImplementedChartProps {}

export default function DifferentArtistsListenedPer({
  className,
}: DifferentArtistsListenedPerProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const result = useAPI(
    api.differentArtistsPer,
    interval.start,
    interval.end,
    interval.timesplit,
  );

  const data = buildXYData(
    result?.map((r) => ({ _id: r._id as DateId, value: r.differents })) ?? [],
    interval.start,
    interval.end,
  );

  const formatX = useFormatXAxis(data);
  const { highlighted, onHover } = useHighlight(data);

  if (!result) {
    return (
      <LoadingImplementedChart
        title="Different artists listened"
        className={className}
      />
    );
  }

  if (result.length > 0 && result[0]?._id == null) {
    return null;
  }

  return (
    <ChartCard
      title="Different artists listened"
      className={className}
      right={
        highlighted && (
          <ChartValue
            label={formatDateWithPrecisionToString(
              highlighted.dateWithPrecision,
            )}
            value={`${formatNumber(highlighted.y)} artists`}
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
