import { api } from "../../../services/apis/api";
import { formatCompactNumber } from "../../../services/numbers";
import { texts } from "../texts";
import TimesplitLine from "../TimesplitLine";
import { ImplementedChartProps } from "../types";

interface DifferentArtistsListenedPerProps extends ImplementedChartProps {}

export default function DifferentArtistsListenedPer({
  className,
}: DifferentArtistsListenedPerProps) {
  const t = texts().differentArtistsListenedPer;

  return (
    <TimesplitLine
      className={className}
      title={t.title}
      request={api.differentArtistsPer}
      y={(r) => r.differents}
      highlightFormat={t.artists}
      yFormat={formatCompactNumber}
      fromZero
    />
  );
}
