import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { SpotifyImage } from "@music-metrics/contract";
import Header from "../../../components/Header";
import IdealImage from "../../../components/IdealImage";
import { MonthFilter } from "../../../components/ListFilters";
import { SELECTION_HELP } from "../../../components/Selectable/Selectable.context";
import PageFailure from "../../../components/PageFailure";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { api } from "../../../services/apis/api";
import { usePageAPI, useConditionalAPI } from "../../../services/hooks/hooks";
import { ALL_TIME, useInfiniteScroll } from "../../../services/hooks/scrolling";
import { useListOrder } from "../../../services/hooks/useListOrder";
import {
  HistoryItem,
  listenedYears,
  monthOfAddress,
} from "../../../services/itemHistory";
import { changeAddress, historyColumns } from "../../../services/listOrder";
import { sharedTexts } from "../../../services/sharedTexts";
import { formatMonthInSentence } from "../../../services/statsDays";
import Listens from "../Listens";
import { texts } from "../texts";
import s from "./index.module.css";

type Details = { name: string; images: SpotifyImage[] } | undefined;

// The name and the images of an item, those of its album for a song
const detailsOf: Record<
  HistoryItem,
  (id: string) => Promise<{ data: Details }>
> = {
  artist: async (id) => {
    const [artist] = (await api.getArtists([id])).data;
    return { data: artist };
  },
  album: async (id) => {
    const [album] = (await api.getAlbums([id])).data;
    return { data: album };
  },
  song: async (id) => {
    const [track] = (await api.getTrackDetails([id])).data;
    if (!track) {
      return { data: undefined };
    }
    const [album] = (await api.getAlbums([track.album])).data;
    return { data: { name: track.name, images: album?.images ?? [] } };
  },
};

const timelineOf = {
  artist: api.getArtistTimeline,
  album: api.getAlbumTimeline,
  song: api.getTrackTimeline,
} satisfies Record<HistoryItem, unknown>;

// The timeline of an item, asked again as its listens change
const timelineAfter = (item: HistoryItem, id: string, _changes: number) =>
  timelineOf[item](id);

interface ItemHistoryProps {
  item: HistoryItem;
}

// Every listen of an artist, an album or a song, as its page counts them, the
// latest first by default, of one month when the address names one.
export default function ItemHistory({ item }: ItemHistoryProps) {
  const { id = "" } = useParams();
  // Another item starts another list
  return <ItemListens key={`${item}/${id}`} item={item} id={id} />;
}

function ItemListens({ item, id }: { item: HistoryItem; id: string }) {
  const [query, setQuery] = useSearchParams();
  const month = monthOfAddress(query);
  const listOrder = useListOrder(historyColumns);
  const asked = { sort: listOrder.sort, order: listOrder.order, month };
  const list = useInfiniteScroll(
    ALL_TIME,
    (_start, _end, number, offset, page = asked) =>
      api.getItemListens(item, id, number, offset, page),
    asked,
  );
  const { data: details, failure } = usePageAPI(detailsOf[item], id);
  // The listens removed or put back so far, which change the months
  const [changes, setChanges] = useState(0);
  const [timeline] = useConditionalAPI(true, timelineAfter, item, id, changes);
  const months =
    timeline && !("code" in timeline) ? listenedYears(timeline.months) : [];
  const t = texts().itemHistory;

  const onMonth = (chosen: string) =>
    setQuery((previous) => changeAddress(previous, { month: chosen }), {
      replace: true,
    });

  if (failure) {
    return <PageFailure missing={failure.missing} />;
  }

  return (
    <div>
      <Header
        left={
          details && (
            <IdealImage
              className={s.image}
              images={details.images}
              size={60}
              alt={details.name}
            />
          )
        }
        title={
          <Link to={`/${item}/${id}`} className={s.name}>
            {details?.name ?? sharedTexts()[item]}
          </Link>
        }
        subtitle={t.subtitles[item]}
        hideInterval
      />
      <div className={s.content}>
        <TitleCard
          title={
            month ? t.ofMonth(formatMonthInSentence(month, "long")) : t.all
          }
          info={SELECTION_HELP}
          wrapRight
          right={
            <MonthFilter month={month ?? ""} onMonth={onMonth} years={months} />
          }>
          <Listens
            list={list}
            sorting={listOrder}
            onSort={listOrder.onSort}
            empty={
              <Text size="normal" className={s.empty}>
                {month ? t.noneInMonth : t.none}
              </Text>
            }
            onChange={() => setChanges((count) => count + 1)}
          />
        </TitleCard>
      </div>
    </div>
  );
}
