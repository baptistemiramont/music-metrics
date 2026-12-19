import InfiniteScroll from "react-infinite-scroll-component";
import { useSelector } from "react-redux";
import AddToPlaylist from "../../../components/AddToPlaylist";
import { GridWrapper } from "../../../components/Grid";
import Header from "../../../components/Header";
import Loader from "../../../components/Loader";
import { DEFAULT_PLAYLIST_NB } from "../../../components/PlaylistDialog/PlaylistDialog";
import TitleCard from "../../../components/TitleCard";
import { api } from "../../../services/apis/api";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import { useInfiniteScroll } from "../../../services/hooks/scrolling";
import { useListOrder } from "../../../services/hooks/useListOrder";
import { topSongColumns } from "../../../services/listOrder";
import ListFilters, { NoMatch } from "../../../components/ListFilters";
import { useSelectTracks } from "../../../services/hooks/useSelectTrack";
import {
  Selectable,
  SELECTION_HELP,
  SelectableContextProvider,
} from "../../../components/Selectable/Selectable.context";
import { RightClickable } from "../../../components/RightClickable/RightClickable";
import { TrackSelectionPopup } from "../../../components/TrackSelectionPopup/TrackSelectionPopup";
import TopTabs from "../TopTabs";
import Track from "./Track";
import TrackHeader from "./Track/TrackHeader";
import { sharedTexts } from "../../../services/sharedTexts";
import { texts } from "../texts";
import s from "./index.module.css";
import { PlaylistContext } from "../../../services/redux/modules/playlist/types";

export default function Songs() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const listOrder = useListOrder(topSongColumns);

  const { items, hasMore, onNext, listKey } = useInfiniteScroll(
    interval,
    api.getBestSongs,
    listOrder.request,
  );

  const context: PlaylistContext = {
    type: "top",
    nb: DEFAULT_PLAYLIST_NB,
    interval: { start: interval.start.getTime(), end: interval.end.getTime() },
  };

  const { anchor, selectedTracks, setAnchor, setSelectedTracks, uniqSongIds } =
    useSelectTracks({ tracks: items.map((item) => item.track), list: listKey });

  const t = texts().songs;
  const { pages } = sharedTexts();

  return (
    <>
      <div>
        <Header title={pages.topSongs} subtitle={t.subtitle} />
        <TopTabs genre={listOrder.genre} />
        <div className={s.content}>
          <TitleCard
            title={pages.topSongs}
            info={SELECTION_HELP}
            wrapRight
            right={
              <ListFilters
                listOrder={listOrder}
                label={t.search}
                interval={interval}>
                <AddToPlaylist context={context} />
              </ListFilters>
            }>
            <SelectableContextProvider
              selected={selectedTracks}
              setSelected={setSelectedTracks}>
              <InfiniteScroll
                next={onNext}
                hasMore={hasMore}
                dataLength={items.length}
                loader={<Loader />}>
                <GridWrapper>
                  <TrackHeader sorting={listOrder} onSort={listOrder.onSort} />
                  {items.map((item, index) => (
                    <Selectable key={item.track.id} index={index}>
                      <RightClickable index={index} onRightClick={setAnchor}>
                        <Track
                          playable
                          rank={item.rank}
                          track={item.track}
                          album={item.album}
                          artists={[item.artist]}
                          count={item.count}
                          totalCount={item.total_count}
                          duration={item.duration_ms}
                          totalDuration={item.total_duration_ms}
                        />
                      </RightClickable>
                    </Selectable>
                  ))}
                </GridWrapper>
                {!hasMore && items.length === 0 && (
                  <NoMatch listOrder={listOrder} />
                )}
              </InfiniteScroll>
            </SelectableContextProvider>
          </TitleCard>
        </div>
      </div>
      <TrackSelectionPopup
        anchor={anchor}
        onClose={() => setAnchor(undefined)}
        songIds={uniqSongIds}
      />
    </>
  );
}
