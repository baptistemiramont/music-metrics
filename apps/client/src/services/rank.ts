// Where an item stands among all the items of its kind, best first, as the
// server sends it with its neighbours: index is the place of the item,
// windowStart the place of the first neighbour sent.
export interface RankWindow {
  index: number;
  windowStart: number;
}

// The rank of an item as the server answers it: its window and the items in it.
export interface RankResponse extends RankWindow {
  results: { id: string; count: number }[];
}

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
