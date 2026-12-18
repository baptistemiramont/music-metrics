import { Button, IconButton } from "@mui/material";
import RestoreIcon from "@mui/icons-material/RestoreRounded";
import clsx from "clsx";
import { useState } from "react";
import InfiniteScroll from "react-infinite-scroll-component";
import Dialog from "../../../components/Dialog";
import IdealImage from "../../../components/IdealImage";
import InlineTrack from "../../../components/InlineTrack";
import Loader from "../../../components/Loader";
import SimpleDialogContent from "../../../components/SimpleDialogContent";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { api } from "../../../services/apis/api";
import { DateFormatter } from "../../../services/date";
import { useAPI } from "../../../services/hooks/hooks";
import { useInfiniteScroll } from "../../../services/hooks/scrolling";
import { plural } from "../../../services/numbers";
import { Interval } from "../../../services/intervals";
import { alertMessage } from "../../../services/redux/modules/message/reducer";
import { useAppDispatch } from "../../../services/redux/tools";
import {
  Timesplit,
  TrackInfoWithFullArtistAlbum,
} from "../../../services/types";
import s from "./index.module.css";

// The list does not follow the period: an interval that never changes, so
// that it loads once.
const ALL_TIME: Interval = {
  timesplit: Timesplit.all,
  start: new Date(0),
  end: new Date(0),
};

export default function RemovedListens() {
  const dispatch = useAppDispatch();
  const total = useAPI(api.getRemovedListensCount);
  const [restored, setRestored] = useState(0);
  // A second click while one restores would shift the next page twice
  const [restoring, setRestoring] = useState<string[]>([]);
  const [askedAll, setAskedAll] = useState(false);
  const { items, hasMore, onNext, updateItems } = useInfiniteScroll(
    ALL_TIME,
    (_start, _end, number, offset) => api.getRemovedListens(number, offset),
  );
  const count = total ? total.count - restored : undefined;

  const failed = (e: unknown) => {
    console.error(e);
    dispatch(
      alertMessage({
        level: "error",
        message: "Could not restore the listens",
      }),
    );
  };

  const restore = async (listen: TrackInfoWithFullArtistAlbum) => {
    setRestoring((ids) => [...ids, listen._id]);
    try {
      await api.restoreListens([listen._id]);
    } catch (e) {
      failed(e);
      return;
    } finally {
      setRestoring((ids) => ids.filter((id) => id !== listen._id));
    }
    updateItems((former) => former.filter((other) => other._id !== listen._id));
    setRestored((former) => former + 1);
  };

  const restoreAll = async () => {
    setAskedAll(false);
    try {
      await api.restoreAllListens();
    } catch (e) {
      failed(e);
      return;
    }
    updateItems(() => []);
    setRestored(total?.count ?? 0);
  };

  return (
    <TitleCard
      title="Removed listens"
      right={
        count ? (
          <Button size="small" onClick={() => setAskedAll(true)}>
            Restore all
          </Button>
        ) : undefined
      }>
      <Text element="span" className={s.text} size="normal">
        The listens you remove from the history count in no statistic. They stay
        known, so that an import does not add them again.
      </Text>
      {count === 0 && (
        <Text className={s.none} size="normal">
          You have not removed any listen
        </Text>
      )}
      <InfiniteScroll
        dataLength={items.length}
        next={onNext}
        hasMore={hasMore}
        loader={<Loader />}>
        {items.map((listen) => (
          <div key={listen._id} className={s.listen}>
            <IdealImage
              className={s.cover}
              images={listen.track.full_album?.images ?? null}
              size={48}
              width={48}
              height={48}
              alt="album"
            />
            <div className={clsx("otext", s.names)}>
              <InlineTrack
                track={listen.track}
                size="normal"
                weight="bold"
                element="div"
              />
              <Text size="normal" className="subtitle">
                {listen.track.full_artists
                  .map((artist) => artist.name)
                  .join(", ")}{" "}
                · {DateFormatter.listenedAt(new Date(listen.played_at))}
              </Text>
            </div>
            <IconButton
              className={s.restore}
              aria-label="Restore"
              title="Restore"
              disabled={restoring.includes(listen._id)}
              onClick={() => void restore(listen)}>
              <RestoreIcon />
            </IconButton>
          </div>
        ))}
      </InfiniteScroll>
      <Dialog
        title={`Restore ${plural(count ?? 0, "listen")}?`}
        open={askedAll}
        onClose={() => setAskedAll(false)}>
        <SimpleDialogContent
          message="They will count again in every statistic."
          actions={
            <Button variant="contained" onClick={() => void restoreAll()}>
              Restore all
            </Button>
          }
        />
      </Dialog>
    </TitleCard>
  );
}
