import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Timesplit } from "@music-metrics/contract";
import { noteFailedCall } from "../failedCalls";
import { Interval } from "../intervals";
import { loadAnswer } from "../loadAnswer";
import { freshAnswer, requestOf } from "../seenAnswers";

// The items a page of an infinite list asks the server for.
export const DEFAULT_ITEMS_TO_LOAD = 20;

// The period of a list that follows none: an interval that never changes, so
// that the list loads once.
export const ALL_TIME: Interval = {
  timesplit: Timesplit.all,
  start: new Date(0),
  end: new Date(0),
};

// The pages of a list received so far, with the list they are for.
interface Pages<T> {
  listKey: string;
  items: T[];
  hasMore: boolean;
}

// The items of a list that starts over, the same from a render to the next.
const NO_ITEMS: never[] = [];

// The items of a list the server sends a page at a time, in the order asked
// for, from the start again whenever the period or the order changes. The first
// page of a list just seen is there at once, when its call is the same on every
// render. One seen longer ago loads again rather than show and change: the
// listens are selected by their places.
export function useInfiniteScroll<T, O = undefined>(
  interval: Interval,
  call: (
    start: Date,
    end: Date,
    nb: number,
    offset: number,
    order?: O,
  ) => Promise<{ data: T[] }>,
  order?: O,
) {
  // The list by the period and the order it is for: a key that changes as the
  // list starts over.
  const listKey = JSON.stringify([interval.start, interval.end, order]);
  const firstPage = requestOf(call, [listKey]);
  const [pages, setPages] = useState<Pages<T>>(() => {
    const items = freshAnswer<T[]>(firstPage)?.data ?? [];
    return {
      listKey,
      items,
      hasMore: items.length === 0 || items.length === DEFAULT_ITEMS_TO_LOAD,
    };
  });
  // The pages kept are for a list another one replaced: it starts empty.
  const { items, hasMore } =
    pages.listKey === listKey
      ? pages
      : { items: NO_ITEMS as T[], hasMore: true };
  // The list the pages are for: a page that comes back for a list another one
  // replaced since is dropped.
  const list = useRef(0);
  // Whether a page of the list is on its way: InfiniteScroll asks again as
  // the list empties, and would have the same page sent twice.
  const loading = useRef(false);
  // The page asked for last, once it failed: of which list, and whether it was
  // to start it
  const [failure, setFailure] = useState<{ listKey: string; isNew: boolean }>();

  // Asks for the next page of the list, or for its first one again.
  const load = (isNew = false) => {
    if ((!hasMore || loading.current) && !isNew) return;
    const asked = list.current;
    loading.current = true;
    setFailure(undefined);
    const askFrom = (offset: number) =>
      call(interval.start, interval.end, DEFAULT_ITEMS_TO_LOAD, offset, order);
    const page = isNew
      ? loadAnswer(firstPage, () => askFrom(0))
      : askFrom(items.length).then(({ data }) => data);
    page
      .then((received) => {
        if (asked !== list.current) return;
        // Before the items show, which may ask for the next ones at once
        loading.current = false;
        const more = received.length === DEFAULT_ITEMS_TO_LOAD;
        setPages((former) => ({
          listKey,
          items:
            isNew || former.listKey !== listKey
              ? received
              : [...former.items, ...received],
          hasMore: more,
        }));
      })
      .catch((error) => {
        console.error(error);
        if (asked === list.current) {
          loading.current = false;
          setFailure({ listKey, isNew });
        }
      });
  };
  const startList = useEffectEvent(() => {
    // Not when the list opened on its first page
    if (items.length === 0) {
      load(true);
    }
  });
  const loadMore = useEffectEvent(() => load());
  const loadAgain = useEffectEvent(() => load(failure?.isNew));

  useEffect(() => {
    list.current += 1;
    loading.current = false;
    startList();
  }, [listKey]);

  const failed = failure?.listKey === listKey;
  useEffect(
    () => (failed ? noteFailedCall(() => loadAgain()) : undefined),
    [failed],
  );

  // InfiniteScroll asks for more when the end of the list comes into view. On a
  // tall screen the first items leave it in view, and nothing would ask again.
  useEffect(() => {
    const fillsScreen =
      document.documentElement.scrollHeight > window.innerHeight * 1.5;
    if (items.length > 0 && hasMore && !fillsScreen) {
      loadMore();
    }
  }, [items.length, hasMore]);

  // Changes the items received as the server changed its list: the next page
  // starts after as many items as the list keeps.
  const updateItems = (update: (items: T[]) => T[]) =>
    setPages((former) =>
      former.listKey === listKey
        ? { ...former, items: update(former.items) }
        : former,
    );

  return { items, hasMore, onNext: () => load(), listKey, updateItems };
}

// A list the server sends a page at a time
export type InfiniteList<T> = ReturnType<typeof useInfiniteScroll<T>>;
