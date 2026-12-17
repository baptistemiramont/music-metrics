import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import { msToMinutes } from "../../../services/stats";
import { getImage } from "../../../services/tools";
import InlineArtist from "../../InlineArtist";
import InlineTrack from "../../InlineTrack";
import BestItem from "../BestItem";
import { ImplementedCardProps } from "../types";

interface BestSongProps extends ImplementedCardProps {}

export default function BestSong({ className }: BestSongProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const result = useAPI(api.getBestSongs, interval.start, interval.end, 1, 0);

  const res = result?.[0];

  return (
    <BestItem
      title="Best song"
      className={className}
      loading={!result}
      image={getImage(res?.album)}
      imageAlt="Your best song"
      name={res ? <InlineTrack size="huge" track={res.track} /> : "No data"}
      subtitle={
        res && <InlineArtist size="normal" artist={res.artist} noStyle />
      }
      stats={[
        {
          label: "Times listened",
          shortLabel: "Listens",
          value: res?.count ?? 0,
        },
        {
          label: "Minutes listened",
          shortLabel: "Minutes",
          value: msToMinutes(res?.duration_ms ?? 0),
        },
      ]}
    />
  );
}
