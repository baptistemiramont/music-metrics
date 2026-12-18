import { useState, useRef, useEffect } from "react";
import { Interval } from "../intervals";

// The items a page of an infinite list asks the server for.
export const DEFAULT_ITEMS_TO_LOAD = 20;

// The items of a list the server sends a page at a time, in the order asked
// for, from the start again whenever the period or the order changes.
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
  const [items, setItems] = useState<T[]>([]);
  const [hasMore, setHasMore] = useState(true);
  // The list the pages are for: a page that comes back for a list another one
  // replaced since is dropped.
  const list = useRef(0);
  // Whether a page of the list is on its way: InfiniteScroll asks again as
  // the list empties, and would have the same page sent twice.
  const loading = useRef(false);

  const ref = useRef<(force?: boolean) => void>(() => {});

  ref.current = async (isNew = false) => {
    if ((!hasMore || loading.current) && !isNew) return;
    const asked = list.current;
    loading.current = true;
    try {
      const result = await call(
        interval.start,
        interval.end,
        DEFAULT_ITEMS_TO_LOAD,
        isNew ? 0 : items.length,
        order,
      );
      if (asked !== list.current) return;
      if (isNew) {
        setItems([...result.data]);
      } else {
        setItems([...items, ...result.data]);
      }
      setHasMore(result.data.length === DEFAULT_ITEMS_TO_LOAD);
    } catch (e) {
      console.error(e);
    } finally {
      if (asked === list.current) {
        loading.current = false;
      }
    }
  };

  // The order by its value: the page gives a new one at each render.
  const orderKey = JSON.stringify(order);

  useEffect(() => {
    list.current += 1;
    loading.current = false;
    setHasMore(true);
    setItems([]);
    setTimeout(() => ref.current?.(true), 0);
  }, [interval, orderKey]);

  // InfiniteScroll asks for more when the end of the list comes into view. On a
  // tall screen the first items leave it in view, and nothing would ask again.
  useEffect(() => {
    const fillsScreen =
      document.documentElement.scrollHeight > window.innerHeight * 1.5;
    if (items.length > 0 && hasMore && !fillsScreen) {
      ref.current();
    }
  }, [items.length, hasMore]);

  // The list by the period and the order it is for: a key that changes as the
  // list starts over.
  const listKey = JSON.stringify([interval.start, interval.end, order]);

  return { items, hasMore, onNext: ref.current, listKey };
}
