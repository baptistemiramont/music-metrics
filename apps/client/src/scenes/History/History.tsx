import { useState } from "react";
import { useSelector } from "react-redux";
import InfiniteScroll from "react-infinite-scroll-component";
import { Button, Snackbar } from "@mui/material";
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
import ListFilters, { NoMatch } from "../../components/ListFilters";
import CheckboxWithText from "../../components/CheckboxWithText";
import {
  Selectable,
  SELECTION_HELP,
  SelectableContextProvider,
} from "../../components/Selectable/Selectable.context";
import { RightClickable } from "../../components/RightClickable/RightClickable";
import { useSelectTracks } from "../../services/hooks/useSelectTrack";
import { TrackSelectionPopup } from "../../components/TrackSelectionPopup/TrackSelectionPopup";
import TrackHeader from "./Track/TrackHeader";
import Track from "./Track";
import { Alert } from "../../components/Message/Message";
import { useIsGuest } from "../../services/hooks/hooks";
import { plural } from "../../services/numbers";
import { alertMessage } from "../../services/redux/modules/message/reducer";
import { useAppDispatch } from "../../services/redux/tools";
import { TrackInfoWithFullArtistAlbum } from "../../services/types";
import s from "./index.module.css";

// The listens removed last, at their places in the list they were removed
// from, for Undo to put them back there.
interface Removed {
  list: string;
  places: number[];
  listens: TrackInfoWithFullArtistAlbum[];
}

export default function History() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const { interval: allInterval } = useSelector(selectRawAllInterval);
  const [followInterval, setFollowInterval] = useState(true);
  const listOrder = useListOrder(historyColumns);
  const { items, hasMore, onNext, listKey, updateItems } = useInfiniteScroll(
    followInterval ? interval : allInterval,
    api.getTracks,
    listOrder.request,
  );

  const { anchor, selectedTracks, setAnchor, setSelectedTracks, uniqSongIds } =
    useSelectTracks({ tracks: items, list: listKey });

  const isGuest = useIsGuest();
  const dispatch = useAppDispatch();
  const [removed, setRemoved] = useState<Removed>();
  // Closed apart from the listens it names, which stay while it fades out
  const [undoOpen, setUndoOpen] = useState(false);

  const remove = async (places: number[]) => {
    const sorted = [...places].sort((a, b) => a - b);
    const listens = sorted.flatMap((place) => items[place] ?? []);
    try {
      await api.removeListens(listens.map((listen) => listen._id));
    } catch (e) {
      console.error(e);
      dispatch(
        alertMessage({
          level: "error",
          message: "Could not remove the listens",
        }),
      );
      return;
    }
    const ids = new Set(listens.map((listen) => listen._id));
    updateItems((former) => former.filter((listen) => !ids.has(listen._id)));
    setSelectedTracks([]);
    setRemoved({ list: listKey, places: sorted, listens });
    setUndoOpen(true);
  };

  const undo = async () => {
    setUndoOpen(false);
    if (!removed) return;
    try {
      await api.restoreListens(removed.listens.map((listen) => listen._id));
    } catch (e) {
      console.error(e);
      dispatch(
        alertMessage({
          level: "error",
          message: "Could not restore the listens",
        }),
      );
      return;
    }
    // Put back from the first place on, each one where it was: the pages
    // received since come after them.
    updateItems((former) => {
      const restored = [...former];
      removed.places.forEach((place, index) => {
        restored.splice(place, 0, removed.listens[index]!);
      });
      return restored;
    });
    setSelectedTracks([]);
  };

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
            info={SELECTION_HELP}
            wrapRight
            right={
              <ListFilters
                listOrder={listOrder}
                label="Search the history"
                interval={followInterval ? interval : allInterval}>
                <CheckboxWithText
                  checked={followInterval}
                  onChecked={setFollowInterval}
                  text="Follow interval"
                />
              </ListFilters>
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
                          album={item.album}
                          track={item.track}
                          onRemove={
                            isGuest ? undefined : () => void remove([index])
                          }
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
        listenCount={selectedTracks.length}
        onRemove={isGuest ? undefined : () => void remove(selectedTracks)}
      />
      <Snackbar
        open={undoOpen && removed?.list === listKey}
        autoHideDuration={6000}
        onClose={(_, reason) => reason !== "clickaway" && setUndoOpen(false)}
        anchorOrigin={{ horizontal: "center", vertical: "top" }}>
        <Alert
          level="info"
          message={`${plural(removed?.listens.length ?? 0, "listen")} removed from stats`}
          onClose={() => setUndoOpen(false)}
          action={
            <Button size="small" onClick={() => void undo()}>
              Undo
            </Button>
          }
        />
      </Snackbar>
    </>
  );
}
