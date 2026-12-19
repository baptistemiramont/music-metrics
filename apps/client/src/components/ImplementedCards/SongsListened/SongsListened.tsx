import { api } from "../../../services/apis/api";
import KeyNumber from "../KeyNumber";
import { texts } from "../texts";
import { ImplementedCardProps } from "../types";
import { useComparedTotal } from "../useComparedTotal";

interface SongsListenedProps extends ImplementedCardProps {}

export default function SongsListened({ className }: SongsListenedProps) {
  const { value, previous } = useComparedTotal(
    api.songsPer,
    ({ count }) => count,
  );
  const t = texts().songsListened;

  return (
    <KeyNumber
      vivid
      title={t.title}
      className={className}
      value={value}
      previous={previous}
    />
  );
}
