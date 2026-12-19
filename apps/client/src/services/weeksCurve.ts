// The bars a hook or a deep dive takes at most on its curve, its weeks
// averaged by groups beyond
const MOST_BARS = 12;

export interface Bar {
  listens: number;
  // A bar of the hook or the deep dive, not of the weeks before it
  held: boolean;
}

// The bars of the curve of a hook or a deep dive: one for each week before
// it, then one for each of its weeks, or for each group of them past
// MOST_BARS, at their average. curve: the listens of each week, those of the
// hook or the deep dive last. weeks: how many those are.
export const barsOf = (curve: number[], weeks: number): Bar[] => {
  const before = curve.slice(0, curve.length - weeks);
  const held = curve.slice(curve.length - weeks);
  const size = Math.ceil(held.length / MOST_BARS);
  const groups = Array.from(
    { length: Math.ceil(held.length / size) },
    (_, bar) => held.slice(bar * size, (bar + 1) * size),
  );
  return [
    ...before.map((listens) => ({ listens, held: false })),
    ...groups.map((group) => ({
      listens: group.reduce((sum, listens) => sum + listens, 0) / group.length,
      held: true,
    })),
  ];
};
