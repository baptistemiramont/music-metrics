import type { RankWindow } from "@music-metrics/contract";

export interface RankPlace {
  rank: number;
  // Whether the neighbour stands above the ranked item, below it, or is the
  // ranked item itself.
  before: boolean;
  after: boolean;
  actual: boolean;
}

// The place of the neighbour k of the window, its rank counted from 1.
export function getRankPlace(
  { index, windowStart }: RankWindow,
  k: number,
): RankPlace {
  const neighbourIndex = windowStart + k;
  return {
    rank: neighbourIndex + 1,
    before: neighbourIndex < index,
    after: neighbourIndex > index,
    actual: neighbourIndex === index,
  };
}
