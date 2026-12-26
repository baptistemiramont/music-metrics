import { ReactNode, useState } from "react";
import InfiniteScroll from "react-infinite-scroll-component";
import { Button, Snackbar } from "@mui/material";
import { TrackInfoWithFullArtistAlbum } from "@music-metrics/contract";
import { api } from "../../services/apis/api";
import Loader from "../../components/Loader";
import { GridWrapper } from "../../components/Grid";
import { InfiniteList } from "../../services/hooks/scrolling";
import { historyColumns, Sorting } from "../../services/listOrder";
import {
  Selectable,
  SelectableContextProvider,
} from "../../components/Selectable/Selectable.context";
import { RightClickable } from "../../components/RightClickable/RightClickable";
import { useSelectTracks } from "../../services/hooks/useSelectTrack";
import { TrackSelectionPopup } from "../../components/TrackSelectionPopup/TrackSelectionPopup";
import { Alert } from "../../components/Message/Message";
import { useIsGuest } from "../../services/hooks/hooks";
import { alertMessage } from "../../services/redux/modules/message/reducer";
import { useAppDispatch } from "../../services/redux/tools";
import TrackHeader from "./Track/TrackHeader";
import Track from "./Track";
import { texts } from "./texts";

type Column = keyof typeof historyColumns;

// The listens removed last, at their places in the list they were removed
// from, for Undo to put them back there.
interface Removed {
  list: string;
  places: number[];
  listens: TrackInfoWithFullArtistAlbum[];
}

interface ListensProps {
  list: InfiniteList<TrackInfoWithFullArtistAlbum>;
  sorting: Sorting<Column>;
  onSort: (column: Column) => void;
  // Shown when the list has no listen
  empty: ReactNode;
  // Once listens of the list were removed, or put back
  onChange?: () => void;
}

// Listens a page at a time, sorted by their date or the time they lasted, that
// the account can select and take out of its statistics, then put back.
export default function Listens({
  list: { items, hasMore, onNext, listKey, updateItems },
  sorting,
  onSort,
  empty,
  onChange,
}: ListensProps) {
  const { anchor, selectedTracks, setAnchor, setSelectedTracks, uniqSongIds } =
    useSelectTracks({ tracks: items, list: listKey });

  const isGuest = useIsGuest();
  const dispatch = useAppDispatch();
  const [removed, setRemoved] = useState<Removed>();
  // Closed apart from the listens it names, which stay while it fades out
  const [undoOpen, setUndoOpen] = useState(false);
  const t = texts().history;

  const remove = async (places: number[]) => {
    const sorted = [...places].sort((a, b) => a - b);
    const listens = sorted.flatMap((place) => items[place] ?? []);
    try {
      await api.removeListens(listens.map((listen) => listen._id));
    } catch (e) {
      console.error(e);
      dispatch(alertMessage({ level: "error", message: t.removeFailed }));
      return;
    }
    const ids = new Set(listens.map((listen) => listen._id));
    updateItems((former) => former.filter((listen) => !ids.has(listen._id)));
    setSelectedTracks([]);
    setRemoved({ list: listKey, places: sorted, listens });
    setUndoOpen(true);
    onChange?.();
  };

  const undo = async () => {
    setUndoOpen(false);
    if (!removed) return;
    try {
      await api.restoreListens(removed.listens.map((listen) => listen._id));
    } catch (e) {
      console.error(e);
      dispatch(alertMessage({ level: "error", message: t.restoreFailed }));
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
    onChange?.();
  };

  return (
    <>
      <SelectableContextProvider
        selected={selectedTracks}
        setSelected={setSelectedTracks}>
        <InfiniteScroll
          dataLength={items.length}
          next={onNext}
          hasMore={hasMore}
          loader={<Loader />}>
          <GridWrapper>
            <TrackHeader sorting={sorting} onSort={onSort} />
            {items.map((item, index) => (
              <Selectable key={item.played_at} index={index}>
                <RightClickable index={index} onRightClick={setAnchor}>
                  <Track
                    listenedAt={new Date(item.played_at)}
                    listenedFor={item.durationMs}
                    artists={item.track.full_artists}
                    album={item.album}
                    track={item.track}
                    onRemove={isGuest ? undefined : () => void remove([index])}
                  />
                </RightClickable>
              </Selectable>
            ))}
          </GridWrapper>
          {!hasMore && items.length === 0 && empty}
        </InfiniteScroll>
      </SelectableContextProvider>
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
          message={t.removed(removed?.listens.length ?? 0)}
          onClose={() => setUndoOpen(false)}
          action={
            <Button size="small" onClick={() => void undo()}>
              {t.undo}
            </Button>
          }
        />
      </Snackbar>
    </>
  );
}
