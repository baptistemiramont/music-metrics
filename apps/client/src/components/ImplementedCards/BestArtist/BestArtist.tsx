import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import { msToMinutes } from "../../../services/stats";
import { getImage } from "../../../services/tools";
import InlineArtist from "../../InlineArtist";
import BestItem from "../BestItem";
import { ImplementedCardProps } from "../types";

interface BestArtistProps extends ImplementedCardProps {}

export default function BestArtist({ className }: BestArtistProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const result = useAPI(api.getBestArtists, interval.start, interval.end, 1, 0);

  const res = result?.[0];

  return (
    <BestItem
      title="Best artist"
      className={className}
      loading={!result}
      image={getImage(res?.artist)}
      imageAlt="Your best artist"
      name={res ? <InlineArtist size="huge" artist={res.artist} /> : "No data"}
      subtitle={res?.artist.genres.slice(0, 2).join(", ")}
      stats={[
        {
          label: "Songs listened",
          shortLabel: "Listens",
          value: res?.count ?? 0,
        },
        {
          label: "Minutes listened",
          shortLabel: "Minutes",
          value: msToMinutes(res?.duration_ms ?? 0),
        },
        {
          label: "Different songs",
          shortLabel: "Songs",
          value: res?.differents ?? 0,
        },
      ]}
    />
  );
}
