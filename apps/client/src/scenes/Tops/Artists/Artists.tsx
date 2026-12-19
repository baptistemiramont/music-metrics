import InfiniteScroll from "react-infinite-scroll-component";
import { useSelector } from "react-redux";
import { GridWrapper } from "../../../components/Grid";
import Header from "../../../components/Header";
import Loader from "../../../components/Loader";
import TitleCard from "../../../components/TitleCard";
import { api } from "../../../services/apis/api";
import { useInfiniteScroll } from "../../../services/hooks/scrolling";
import { useListOrder } from "../../../services/hooks/useListOrder";
import { topArtistColumns } from "../../../services/listOrder";
import ListFilters, { NoMatch } from "../../../components/ListFilters";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import TopTabs from "../TopTabs";
import Artist from "./Artist";
import ArtistHeader from "./Artist/ArtistHeader";
import { sharedTexts } from "../../../services/sharedTexts";
import { texts } from "../texts";
import s from "./index.module.css";

export default function Artists() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const listOrder = useListOrder(topArtistColumns);
  const { items, hasMore, onNext } = useInfiniteScroll(
    interval,
    api.getBestArtists,
    listOrder.request,
  );
  const t = texts().artists;
  const { pages } = sharedTexts();

  return (
    <div>
      <Header title={pages.topArtists} subtitle={t.subtitle} />
      <TopTabs genre={listOrder.genre} />
      <div className={s.content}>
        <TitleCard
          title={pages.topArtists}
          wrapRight
          right={
            <ListFilters
              listOrder={listOrder}
              label={t.search}
              interval={interval}
            />
          }>
          <InfiniteScroll
            next={onNext}
            hasMore={hasMore}
            dataLength={items.length}
            loader={<Loader />}>
            <GridWrapper>
              <ArtistHeader sorting={listOrder} onSort={listOrder.onSort} />
              {items.map((item) => (
                <Artist
                  key={item.artist.id}
                  rank={item.rank}
                  artist={item.artist}
                  count={item.count}
                  totalCount={item.total_count}
                  duration={item.duration_ms}
                  totalDuration={item.total_duration_ms}
                />
              ))}
            </GridWrapper>
            {!hasMore && items.length === 0 && (
              <NoMatch listOrder={listOrder} />
            )}
          </InfiniteScroll>
        </TitleCard>
      </div>
    </div>
  );
}
