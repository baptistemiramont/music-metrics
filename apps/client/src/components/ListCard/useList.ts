import { useState } from "react";
import { CountedList } from "../../services/apis/discoveries";
import { useAPI, useConditionalAPI } from "../../services/hooks/hooks";

// What a list shows at first
export const SHOWN = 10;

export interface ListState<List> {
  // Null while it loads
  list: List | null;
  // All of it was asked for, and is still loading
  all: boolean;
  loadingAll: boolean;
  showAll: () => void;
}

// A list given first, then all of it asked with these arguments once asked
// for, until they change
export function useUnfolding<Args extends (Date | string)[], List>(
  first: List | null,
  call: (...args: [...Args, number | undefined]) => Promise<{ data: List }>,
  ...args: Args
): ListState<List> {
  const asked = args
    .map((arg) => (arg instanceof Date ? arg.getTime() : arg))
    .join(" ");
  const [allAskedFor, setAllAskedFor] = useState<string>();
  const all = allAskedFor === asked;
  const [full] = useConditionalAPI(all, call, ...args, undefined);
  return {
    list: full ?? first,
    all,
    loadingAll: all && full === null,
    showAll: () => setAllAskedFor(asked),
  };
}

// A list asked with these arguments, then how many items to list: its SHOWN
// first, all of it once asked for, until the arguments change
export function useList<Args extends (Date | string)[], List>(
  call: (...args: [...Args, number | undefined]) => Promise<{ data: List }>,
  ...args: Args
): ListState<List> {
  const first = useAPI(call, ...args, SHOWN);
  return useUnfolding(first, call, ...args);
}

// A list known whole: its first items, all of them once asked for
export function useShownList<Item>(
  items: Item[],
  first: number,
): ListState<CountedList<Item>> {
  const [all, setAll] = useState(false);
  return {
    list: { count: items.length, items: all ? items : items.slice(0, first) },
    all,
    loadingAll: false,
    showAll: () => setAll(true),
  };
}
