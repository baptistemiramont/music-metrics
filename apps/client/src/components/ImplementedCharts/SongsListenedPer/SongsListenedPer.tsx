import { api } from "../../../services/apis/api";
import { formatCompactNumber, formatNumber } from "../../../services/numbers";
import TimesplitLine from "../TimesplitLine";
import { ImplementedChartProps } from "../types";

interface SongsListenedPerProps extends ImplementedChartProps {}

export default function SongsListenedPer({ className }: SongsListenedPerProps) {
  return (
    <TimesplitLine
      className={className}
      title="Songs listened"
      request={api.songsPer}
      y={(r) => r.count}
      highlightFormat={(y) => `${formatNumber(y)} songs`}
      yFormat={formatCompactNumber}
      fromZero
    />
  );
}
