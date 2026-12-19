import { useSelector } from "react-redux";
import InfiniteScroll from "react-infinite-scroll-component";
import Header from "../../../components/Header";
import TitleCard from "../../../components/TitleCard";
import { api } from "../../../services/apis/api";
import Loader from "../../../components/Loader";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import { GridWrapper } from "../../../components/Grid";
import { useInfiniteScroll } from "../../../services/hooks/scrolling";
import { useListOrder } from "../../../services/hooks/useListOrder";
import { topAlbumColumns } from "../../../services/listOrder";
import ListFilters, { NoMatch } from "../../../components/ListFilters";
import AlbumHeader from "./Album/AlbumHeader";
import Album from "./Album";
import TopTabs from "../TopTabs";
import { sharedTexts } from "../../../services/sharedTexts";
import { texts } from "../texts";
import s from "./index.module.css";

export default function Albums() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const listOrder = useListOrder(topAlbumColumns);
  const { items, hasMore, onNext } = useInfiniteScroll(
    interval,
    api.getBestAlbums,
    listOrder.request,
  );
  const t = texts().albums;
  const { pages } = sharedTexts();

  return (
    <div>
      <Header title={pages.topAlbums} subtitle={t.subtitle} />
      <TopTabs genre={listOrder.genre} />
      <div className={s.content}>
        <TitleCard
          title={pages.topAlbums}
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
              <AlbumHeader sorting={listOrder} onSort={listOrder.onSort} />
              {items.map((item) => (
                <Album
                  key={item.album.id}
                  rank={item.rank}
                  artists={[item.artist]}
                  album={item.album}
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
