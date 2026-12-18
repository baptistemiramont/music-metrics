import ChartCard from "../../components/ChartCard";
import ChartValue from "../../components/ChartCard/ChartValue";
import Bar from "../../components/charts/Bar";
import { useHighlight } from "../../components/charts/useHighlight";
import { Recap } from "../../services/apis/recap";
import { formatCompactNumber, formatNumber } from "../../services/numbers";
import { msToMinutes } from "../../services/stats";
import { plural } from "../../services/numbers";
import { formatMonth } from "./texts";
import s from "./index.module.css";

interface MonthsProps {
  months: Recap["months"];
}

export default function Months({ months }: MonthsProps) {
  const data = months.map((month, index) => ({
    x: index,
    y: msToMinutes(month.durationMs),
    listens: month.listens,
  }));
  const { highlighted, onHover } = useHighlight(data);
  const monthAt = (index: number) => months[index] ?? months[0]!;

  return (
    <ChartCard
      title="Time listened per month"
      className={s.chart}
      right={
        highlighted && (
          <ChartValue
            label={formatMonth(monthAt(highlighted.x), "long")}
            value={`${formatNumber(highlighted.y)} min`}
            detail={plural(highlighted.listens, "listen")}
          />
        )
      }>
      <Bar
        data={data}
        xFormat={(index: number) => formatMonth(monthAt(index), "short")}
        yFormat={formatCompactNumber}
        highlighted={highlighted}
        onHover={onHover}
      />
    </ChartCard>
  );
}
