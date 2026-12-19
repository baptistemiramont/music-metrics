import { api } from "../../../services/apis/api";
import KeyNumber from "../KeyNumber";
import { texts } from "../texts";
import { ImplementedCardProps } from "../types";
import { useComparedTotal } from "../useComparedTotal";

interface ArtistsListenedProps extends ImplementedCardProps {}

export default function ArtistsListened({ className }: ArtistsListenedProps) {
  const { value, previous } = useComparedTotal(
    api.differentArtistsPer,
    ({ differents }) => differents,
  );
  const t = texts().artistsListened;

  return (
    <KeyNumber
      title={t.title}
      className={className}
      value={value}
      previous={previous}
      legend={t.different(value ?? 0)}
    />
  );
}
