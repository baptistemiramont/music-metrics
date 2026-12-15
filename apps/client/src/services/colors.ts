// The series that get a color of their own, the others share a grey: past a
// few colors, nobody can tell them apart.
const COLORED_SERIES = 8;

export function getColor(index: number) {
  if (index < COLORED_SERIES) {
    return `var(--series-${index + 1})`;
  }
  return "var(--series-rest)";
}

// The colors go to the series that weigh the most.
export function sortSeriesByWeight(
  keys: string[],
  data: Record<string, unknown>[],
) {
  const weights = new Map(
    keys.map((key) => [
      key,
      data.reduce((acc, curr) => acc + (Number(curr[key]) || 0), 0),
    ]),
  );
  return [...keys].sort((a, b) => weights.get(b)! - weights.get(a)!);
}
