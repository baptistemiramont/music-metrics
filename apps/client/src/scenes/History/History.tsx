import { useState } from "react";
import { useSelector } from "react-redux";
import InfiniteScroll from "react-infinite-scroll-component";
import { api } from "../../services/apis/api";
import Header from "../../components/Header";
import Loader from "../../components/Loader";
import TitleCard from "../../components/TitleCard";
import {
  selectRawAllInterval,
  selectRawIntervalDetail,
} from "../../services/redux/modules/user/selector";
import { GridWrapper } from "../../components/Grid";
import { useInfiniteScroll } from "../../services/hooks/scrolling";
import { useListOrder } from "../../services/hooks/useListOrder";
import { historyColumns } from "../../services/listOrder";
import ListSearch, { NoMatch } from "../../components/ListSearch";
import CheckboxWithText from "../../components/CheckboxWithText";
import {
  Selectable,
  SelectableContextProvider,
} from "../../components/Selectable/Selectable.context";
import { RightClickable } from "../../components/RightClickable/RightClickable";
import { useSelectTracks } from "../../services/hooks/useSelectTrack";
import { TrackSelectionPopup } from "../../components/TrackSelectionPopup/TrackSelectionPopup";
import TrackHeader from "./Track/TrackHeader";
import Track from "./Track";
import s from "./index.module.css";

export default function History() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const { interval: allInterval } = useSelector(selectRawAllInterval);
  const [followInterval, setFollowInterval] = useState(true);
  const listOrder = useListOrder(historyColumns);
  const { items, hasMore, onNext, listKey } = useInfiniteScroll(
    followInterval ? interval : allInterval,
    api.getTracks,
    listOrder.request,
  );

  const { anchor, selectedTracks, setAnchor, setSelectedTracks, uniqSongIds } =
    useSelectTracks({ tracks: items, list: listKey });

  return (
    <>
      <div>
        <Header
          title="History"
          subtitle="Here are the songs you listened to, the latest first by default"
        />
        <div className={s.content}>
          <TitleCard
            title="Your history"
            info="You can select tracks by clicking them, ctrl-clicking them to add to the selection. You can also use shift-click to expand your selection"
            right={
              <div className={s.actions}>
                <ListSearch
                  search={listOrder.search}
                  onSearch={listOrder.onSearch}
                  label="Search the history"
                />
                <CheckboxWithText
                  checked={followInterval}
                  onChecked={setFollowInterval}
                  text="Follow interval"
                />
              </div>
            }>
            <SelectableContextProvider
              selected={selectedTracks}
              setSelected={setSelectedTracks}>
              <InfiniteScroll
                dataLength={items.length}
                next={onNext}
                hasMore={hasMore}
                loader={<Loader />}>
                <GridWrapper>
                  <TrackHeader sorting={listOrder} onSort={listOrder.onSort} />
                  {items.map((item, index) => (
                    <Selectable key={item.played_at} index={index}>
                      <RightClickable index={index} onRightClick={setAnchor}>
                        <Track
                          listenedAt={new Date(item.played_at)}
                          listenedFor={item.durationMs}
                          artists={item.track.full_artists}
                          album={item.track.full_album}
                          track={item.track}
                        />
                      </RightClickable>
                    </Selectable>
                  ))}
                </GridWrapper>
                {!hasMore && items.length === 0 && listOrder.searched && (
                  <NoMatch search={listOrder.searched} />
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
