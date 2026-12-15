import ChartCard from "../../../components/ChartCard";
import Bar from "../../../components/charts/Bar";
import { useHighlight } from "../../../components/charts/useHighlight";
import ChartValue from "../../../components/ChartCard/ChartValue";
import { ArtistStatsResponse } from "../../../services/apis/api";
import { DateFormatter } from "../../../services/date";
import { formatNumber, formatPercent } from "../../../services/numbers";
import { msToMinutes } from "../../../services/stats";

interface DayRepartitionProps {
  stats: ArtistStatsResponse["dayRepartition"];
  className?: string;
}

export default function DayRepartition({
  stats,
  className,
}: DayRepartitionProps) {
  const total = stats.reduce((acc, curr) => acc + curr.count, 0);
  const data = Array.from(Array(24).keys()).map((idx) => {
    const stat = stats.find((st) => st._id === idx);

    return {
      x: idx,
      y: stat ? Math.floor((stat.count / total) * 1000) / 10 : 0,
      count: stat?.count ?? 0,
      duration: stat?.duration ?? 0,
    };
  });

  const { highlighted, onHover } = useHighlight(data);

  return (
    <ChartCard
      title="Day repartition of your listening"
      className={className}
      right={
        highlighted && (
          <ChartValue
            label={DateFormatter.fromNumberToTime(highlighted.x)}
            value={formatPercent(highlighted.y)}
            detail={`${formatNumber(highlighted.count)} songs, ${formatNumber(
              msToMinutes(highlighted.duration),
            )} min`}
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
