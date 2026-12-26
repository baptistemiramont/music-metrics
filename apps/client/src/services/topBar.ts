import type { Measured } from "@music-metrics/contract";
import type { Measure } from "./timeline";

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
