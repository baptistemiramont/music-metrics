import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import {
  buildXYData,
  formatDateWithPrecisionToString,
  formatYAxisDate,
  useFormatXAxis,
} from "../../../services/stats";
import { DateId } from "../../../services/types";
import ChartCard from "../../ChartCard";
import ChartValue from "../../ChartCard/ChartValue";
import Line from "../../charts/Line";
import { useHighlight } from "../../charts/useHighlight";
import LoadingImplementedChart from "../LoadingImplementedChart";
import { ImplementedChartProps } from "../types";

interface AverageAlbumReleaseDateProps extends ImplementedChartProps {}

export default function AverageAlbumReleaseDate({
  className,
}: AverageAlbumReleaseDateProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const result = useAPI(
    api.albumDateRatio,
    interval.start,
    interval.end,
    interval.timesplit,
  );

  const data = buildXYData(
    result?.map((r) => ({
      _id: r._id as DateId,
      value: Math.floor(r.totalYear * 100) / 100,
    })) ?? [],
    interval.start,
    interval.end,
    true,
  );

  const formatX = useFormatXAxis(data);
  const { highlighted, onHover } = useHighlight(data);

  if (!result) {
    return (
      <LoadingImplementedChart
        title="Average album release date"
        className={className}
      />
    );
  }

  if (result.length > 0 && result[0]?._id == null) {
    return null;
  }

  return (
    <ChartCard
      title="Average album release date"
      className={className}
      right={
        highlighted && (
          <ChartValue
            label={formatDateWithPrecisionToString(
              highlighted.dateWithPrecision,
            )}
            value={formatYAxisDate(highlighted.y)}
          />
        )
      }>
      <Line
        data={data}
        xFormat={formatX}
        yFormat={formatYAxisDate}
        highlighted={highlighted}
        onHover={onHover}
      />
    </ChartCard>
  );
}
