import { api } from "../../../services/apis/api";
import { formatYAxisDate } from "../../../services/stats";
import { texts } from "../texts";
import TimesplitLine from "../TimesplitLine";
import { ImplementedChartProps } from "../types";

interface AverageAlbumReleaseDateProps extends ImplementedChartProps {}

export default function AverageAlbumReleaseDate({
  className,
}: AverageAlbumReleaseDateProps) {
  return (
    <TimesplitLine
      className={className}
      title={texts().averageAlbumReleaseDate.title}
      request={api.albumDateRatio}
      y={(r) => Math.floor(r.totalYear * 100) / 100}
      highlightFormat={formatYAxisDate}
      yFormat={formatYAxisDate}
      doNotFillData
    />
  );
}
