import { api } from "../../../services/apis/api";
import { formatCompactNumber, formatNumber } from "../../../services/numbers";
import TimesplitLine from "../TimesplitLine";
import { ImplementedChartProps } from "../types";

interface DifferentArtistsListenedPerProps extends ImplementedChartProps {}

export default function DifferentArtistsListenedPer({
  className,
}: DifferentArtistsListenedPerProps) {
  return (
    <TimesplitLine
      className={className}
      title="Different artists listened"
      request={api.differentArtistsPer}
      y={(r) => r.differents}
      highlightFormat={(y) => `${formatNumber(y)} artists`}
      yFormat={formatCompactNumber}
      fromZero
    />
  );
}
