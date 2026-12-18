import { api } from "../../../services/apis/api";
import { formatCompactNumber, formatNumber } from "../../../services/numbers";
import { msToMinutes } from "../../../services/stats";
import { texts } from "../texts";
import TimesplitLine from "../TimesplitLine";
import { ImplementedChartProps } from "../types";

interface TimeListenedPerProps extends ImplementedChartProps {}

export default function TimeListenedPer({ className }: TimeListenedPerProps) {
  return (
    <TimesplitLine
      className={className}
      title={texts().timeListenedPer.title}
      request={api.timePer}
      y={(r) => msToMinutes(r.count)}
      highlightFormat={(y) => `${formatNumber(y)} min`}
      yFormat={formatCompactNumber}
      fromZero
    />
  );
}
