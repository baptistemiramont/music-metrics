import { useState, useRef, useEffect } from "react";
import { Interval } from "../intervals";

// The items a page of an infinite list asks the server for.
export const DEFAULT_ITEMS_TO_LOAD = 20;

export function useInfiniteScroll<T>(
  interval: Interval,
  call: (
    start: Date,
    end: Date,
    nb: number,
    offset: number,
  ) => Promise<{ data: T[] }>,
  filter?: (item: T) => boolean,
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
      );
      if (asked !== list.current) return;
      const filteredData = filter ? result.data.filter(filter) : result.data;
      if (isNew) {
        setItems([...filteredData]);
      } else {
        setItems([...items, ...filteredData]);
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

  useEffect(() => {
    list.current += 1;
    loading.current = false;
    setHasMore(true);
    setItems([]);
    setTimeout(() => ref.current?.(true), 0);
  }, [interval]);

  // InfiniteScroll asks for more when the end of the list comes into view. On a
  // tall screen the first items leave it in view, and nothing would ask again.
  useEffect(() => {
    const fillsScreen =
      document.documentElement.scrollHeight > window.innerHeight * 1.5;
    if (items.length > 0 && hasMore && !fillsScreen) {
      ref.current();
    }
  }, [items.length, hasMore]);

  return { items, hasMore, onNext: ref.current };
}
