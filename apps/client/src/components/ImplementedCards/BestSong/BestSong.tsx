import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import { sharedTexts } from "../../../services/sharedTexts";
import { msToMinutes } from "../../../services/stats";
import { getImage } from "../../../services/tools";
import InlineArtist from "../../InlineArtist";
import InlineTrack from "../../InlineTrack";
import BestItem from "../BestItem";
import { texts } from "../texts";
import { ImplementedCardProps } from "../types";

interface BestSongProps extends ImplementedCardProps {}

export default function BestSong({ className }: BestSongProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const result = useAPI(api.getBestSongs, interval.start, interval.end, 1, 0);

  const res = result?.[0];
  const t = texts().bestSong;

  return (
    <BestItem
      title={t.title}
      className={className}
      loading={!result}
      image={getImage(res?.album)}
      imageAlt={t.imageAlt}
      name={
        res ? (
          <InlineTrack size="huge" track={res.track} />
        ) : (
          sharedTexts().noData
        )
      }
      subtitle={
        res && <InlineArtist size="normal" artist={res.artist} noStyle />
      }
      stats={[
        {
          label: t.listens,
          shortLabel: t.shortListens,
          value: res?.count ?? 0,
        },
        {
          label: t.minutes,
          shortLabel: t.shortMinutes,
          value: msToMinutes(res?.duration_ms ?? 0),
        },
      ]}
    />
  );
}
