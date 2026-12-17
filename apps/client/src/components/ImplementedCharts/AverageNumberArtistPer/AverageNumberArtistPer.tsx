import { api } from "../../../services/apis/api";
import TimesplitLine from "../TimesplitLine";
import { ImplementedChartProps } from "../types";

interface AverageNumberArtistPerProps extends ImplementedChartProps {}

export default function AverageNumberArtistPer({
  className,
}: AverageNumberArtistPerProps) {
  return (
    <TimesplitLine
      className={className}
      title="Average feats per song"
      request={api.featRatio}
      y={(r) => Math.floor(r.average * 100) / 100}
      highlightFormat={(y) => `${y} ${y === 1 ? "artist" : "artists"}`}
    />
  );
}
