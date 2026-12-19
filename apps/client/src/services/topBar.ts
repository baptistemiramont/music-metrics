import type { Measure } from "./timeline";

// What an item of a top is measured by: its listens and its time, and those
// of the number one of the top, the item ranked first
export interface Measured {
  count: number;
  duration_ms: number;
  first_count: number;
  first_duration_ms: number;
}

// The measures of an item of a top, with the listens and the time of the
// period it takes its share of
export interface TopItemMeasures extends Measured {
  total_count: number;
  total_duration_ms: number;
}

// From 0 to 1, the bar of an item of a top: what its rank counts, its listens
// or its time, against the same of the number one, however the top is sorted
// or narrowed
export function barOf(item: Measured, rankedBy: Measure) {
  const [value, first] =
    rankedBy === "number"
      ? [item.count, item.first_count]
      : [item.duration_ms, item.first_duration_ms];
  return first > 0 ? value / first : 0;
}
