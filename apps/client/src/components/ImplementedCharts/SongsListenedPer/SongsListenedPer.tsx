import { api } from "../../../services/apis/api";
import { formatCompactNumber } from "../../../services/numbers";
import { texts } from "../texts";
import TimesplitLine from "../TimesplitLine";
import { ImplementedChartProps } from "../types";

interface SongsListenedPerProps extends ImplementedChartProps {}

export default function SongsListenedPer({ className }: SongsListenedPerProps) {
  const t = texts().songsListenedPer;

  return (
    <TimesplitLine
      className={className}
      title={t.title}
      request={api.songsPer}
      y={(r) => r.count}
      highlightFormat={t.songs}
      yFormat={formatCompactNumber}
      fromZero
    />
  );
}
