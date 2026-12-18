import { useState } from "react";
import { useAPI, useConditionalAPI } from "../../services/hooks/hooks";
import { Interval } from "../../services/intervals";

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

// A list of the period, its SHOWN first, all of it once asked for, until the
// period changes
export function useList<List>(
  call: (start: Date, end: Date, limit?: number) => Promise<{ data: List }>,
  { start, end }: Interval,
): ListState<List> {
  const period = `${start.getTime()}-${end.getTime()}`;
  const [allAskedFor, setAllAskedFor] = useState<string>();
  const all = allAskedFor === period;
  const first = useAPI(call, start, end, SHOWN);
  const [full] = useConditionalAPI(all, call, start, end, undefined);
  return {
    list: full ?? first,
    all,
    loadingAll: all && full === null,
    showAll: () => setAllAskedFor(period),
  };
}
