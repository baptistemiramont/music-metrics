import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import { sharedTexts } from "../../../services/sharedTexts";
import { msToMinutes } from "../../../services/stats";
import { getImage } from "../../../services/tools";
import InlineArtist from "../../InlineArtist";
import BestItem from "../BestItem";
import { texts } from "../texts";
import { ImplementedCardProps } from "../types";

interface BestArtistProps extends ImplementedCardProps {}

export default function BestArtist({ className }: BestArtistProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const result = useAPI(api.getBestArtists, interval.start, interval.end, 1, 0);

  const res = result?.[0];
  const t = texts().bestArtist;

  return (
    <BestItem
      title={t.title}
      className={className}
      loading={!result}
      image={getImage(res?.artist)}
      imageAlt={t.imageAlt}
      name={
        res ? (
          <InlineArtist size="huge" artist={res.artist} />
        ) : (
          sharedTexts().noData
        )
      }
      subtitle={res?.artist.genres.slice(0, 2).join(", ")}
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
        {
          label: t.songs,
          shortLabel: t.shortSongs,
          value: res?.differents ?? 0,
        },
      ]}
    />
  );
}
