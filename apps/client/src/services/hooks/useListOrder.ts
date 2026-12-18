import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Columns, readListOrder, sortByColumn } from "../listOrder";

// The time a search waits for the typing to stop before it is asked for.
const SEARCH_DELAY_MS = 300;

// The order of a list, kept in the address of its page so that coming back to
// it finds it again. The search goes there once the typing stops: the address
// changes after the keystroke, and a field that showed it would lose letters.
export function useListOrder<S extends string>(columns: Columns<S>) {
  const [query, setQuery] = useSearchParams();
  const listOrder = readListOrder(query, columns);

  // The search as it is typed, and as it was last given to the address.
  const [typed, setTyped] = useState(listOrder.search);
  const [given, setGiven] = useState(listOrder.search);
  // The search of the address as the list last read it: when it changes
  // otherwise than from the field, by a link or a step back, the field
  // follows it.
  const [read, setRead] = useState(listOrder.search);
  if (listOrder.search !== read) {
    setRead(listOrder.search);
    if (listOrder.search !== given) {
      setGiven(listOrder.search);
      setTyped(listOrder.search);
    }
  }

  // The other parameters of the address, a public token among them, stay.
  const update = useCallback(
    (changes: Record<string, string>) =>
      setQuery(
        (previous) => {
          const next = new URLSearchParams(previous);
          Object.entries(changes).forEach(([key, value]) => {
            if (value) {
              next.set(key, value);
            } else {
              next.delete(key);
            }
          });
          return next;
        },
        { replace: true },
      ),
    [setQuery],
  );

  useEffect(() => {
    if (typed === given) return undefined;
    const timeout = setTimeout(() => {
      setGiven(typed);
      update({ q: typed });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [typed, given, update]);

  return {
    sort: listOrder.sort,
    order: listOrder.order,
    // The search in the field, and the one the list shows.
    search: typed,
    searched: listOrder.search,
    genre: listOrder.genre,
    request: {
      sort: listOrder.sort,
      order: listOrder.order,
      search: listOrder.search.trim() || undefined,
      genre: listOrder.genre || undefined,
    },
    onSort: (column: S) =>
      update({ ...sortByColumn(listOrder, column, columns) }),
    onSearch: setTyped,
    onGenre: (genre: string) => update({ genre }),
  };
}
