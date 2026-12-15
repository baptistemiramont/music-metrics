import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import Bar from "../../charts/Bar";
import { ImplementedChartProps } from "../types";
import ChartCard from "../../ChartCard";
import LoadingImplementedChart from "../LoadingImplementedChart";
import {
  selectRawIntervalDetail,
  selectStatMeasurement,
} from "../../../services/redux/modules/user/selector";
import ChartValue from "../../ChartCard/ChartValue";
import { useHighlight } from "../../charts/useHighlight";
import { DateFormatter } from "../../../services/date";
import { formatNumber, formatPercent } from "../../../services/numbers";
import { msToMinutes } from "../../../services/stats";

interface ListeningRepartitionProps extends ImplementedChartProps {}

export default function ListeningRepartition({
  className,
}: ListeningRepartitionProps) {
  const measurement = useSelector(selectStatMeasurement);
  const { interval } = useSelector(selectRawIntervalDetail);
  const result = useAPI(api.timePerHourOfDay, interval.start, interval.end);

  const total = result?.reduce((acc, curr) => acc + curr.count, 0) ?? 0;
  const data = Array.from(Array(24).keys()).map((i) => {
    const dataValue = result?.find((r) => r._id === i);
    if (!dataValue) {
      return { x: i, y: 0, count: 0 };
    }
    return {
      x: i,
      y: Math.floor((dataValue.count / total) * 1000) / 10,
      count: dataValue.count,
    };
  });

  const { highlighted, onHover } = useHighlight(data);

  const formatCount = (count: number) =>
    measurement === "number"
      ? `${formatNumber(count)} songs`
      : `${formatNumber(msToMinutes(count))} min`;

  if (!result) {
    return (
      <LoadingImplementedChart
        className={className}
        title="Listening distribution over day"
      />
    );
  }

  return (
    <ChartCard
      className={className}
      title="Listening distribution over day"
      right={
        highlighted && (
          <ChartValue
            label={DateFormatter.fromNumberToTime(highlighted.x)}
            value={formatPercent(highlighted.y)}
            detail={formatCount(highlighted.count)}
          />
        )
      }>
      <Bar
        data={data}
        xFormat={DateFormatter.fromNumberToHour}
        yFormat={formatPercent}
        highlighted={highlighted}
        onHover={onHover}
      />
    </ChartCard>
  );
}
