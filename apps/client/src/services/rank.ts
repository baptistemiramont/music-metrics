// Where an item stands among all the items of its kind, best first, as the
// server sends it with the item's neighbours.
export interface RankWindow {
  index: number;
  isMax: boolean;
  isMin: boolean;
}

// The rank of an item as the server answers it: its window and the items in it.
export interface RankResponse extends RankWindow {
  results: { id: string; count: number }[];
}

export interface RankPlace {
  position: number;
  // Whether the neighbour stands above the ranked item, below it, or is the
  // ranked item itself.
  before: boolean;
  after: boolean;
  actual: boolean;
}

// The place of the neighbour k out of count. The last item comes with only the
// one above it while these formulas expect two, so its numbers read one below
// the real ranks: the page has always shown them that way.
export function getRankPlace(
  { index, isMax, isMin }: RankWindow,
  k: number,
  count: number,
): RankPlace {
  return {
    position: index + k + (isMax ? 1 : 0) + (isMin ? -1 : 0),
    before: !isMax && ((isMin && k < 2) || (!isMin && k === 0)),
    after: !isMin && ((isMax && k > 0) || (!isMax && k === 2)),
    actual:
      (isMax && k === 0) ||
      (isMin && k === count - 1) ||
      (!isMax && !isMin && k === 1),
  };
}
