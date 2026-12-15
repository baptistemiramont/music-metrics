// What the charts have in common: no axis lines, only the horizontal grid, and
// the font of the numbers.
export const axisProps = {
  axisLine: false,
  tickLine: false,
  tickMargin: 10,
  tick: { fill: "var(--text-grey)" },
  style: { fontFamily: "var(--font-title)", fontSize: 12, fontWeight: 500 },
} as const;

export const gridProps = {
  vertical: false,
  stroke: "var(--border-color)",
} as const;

export const chartMargin = { top: 8, right: 4, bottom: 0, left: 0 };
