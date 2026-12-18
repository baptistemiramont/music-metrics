import { api } from "../../../services/apis/api";
import { texts } from "../texts";
import TimesplitLine from "../TimesplitLine";
import { ImplementedChartProps } from "../types";

interface AverageNumberArtistPerProps extends ImplementedChartProps {}

export default function AverageNumberArtistPer({
  className,
}: AverageNumberArtistPerProps) {
  const t = texts().averageNumberArtistPer;

  return (
    <TimesplitLine
      className={className}
      title={t.title}
      request={api.featRatio}
      y={(r) => Math.floor(r.average * 100) / 100}
      highlightFormat={t.artists}
    />
  );
}
