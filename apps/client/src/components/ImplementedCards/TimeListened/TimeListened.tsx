import { api } from "../../../services/apis/api";
import { formatNumber } from "../../../services/numbers";
import { msToMinutes } from "../../../services/stats";
import KeyNumber from "../KeyNumber";
import { texts } from "../texts";
import { ImplementedCardProps } from "../types";
import { useComparedTotal } from "../useComparedTotal";

interface TimeListenedProps extends ImplementedCardProps {}

export default function TimeListened({ className }: TimeListenedProps) {
  const { value, previous } = useComparedTotal(
    api.timePer,
    ({ count }) => count,
  );
  const t = texts().timeListened;

  return (
    <KeyNumber
      title={(ms) => t.title(msToMinutes(ms))}
      className={className}
      value={value}
      previous={previous}
      format={(ms) => formatNumber(msToMinutes(ms))}
    />
  );
}
