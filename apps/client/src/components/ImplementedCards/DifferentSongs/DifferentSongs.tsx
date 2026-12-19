import { api } from "../../../services/apis/api";
import KeyNumber from "../KeyNumber";
import { texts } from "../texts";
import { ImplementedCardProps } from "../types";
import { useComparedTotal } from "../useComparedTotal";

interface DifferentSongsProps extends ImplementedCardProps {}

export default function DifferentSongs({ className }: DifferentSongsProps) {
  const { value, previous } = useComparedTotal(
    api.songsPer,
    ({ differents }) => differents,
  );
  const t = texts().differentSongs;

  return (
    <KeyNumber
      title={t.title}
      className={className}
      value={value}
      previous={previous}
    />
  );
}
