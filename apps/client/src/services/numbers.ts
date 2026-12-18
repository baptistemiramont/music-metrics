const full = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});

// The app is in English only, whatever the format chosen for the dates.
export const formatNumber = (value: number) => full.format(value);

// A count with its noun: 1 listen, 2 listens
export const plural = (count: number, word: string) =>
  `${formatNumber(count)} ${word}${count === 1 ? "" : "s"}`;

export const formatPercent = (value: number) => `${value}%`;

// For the axes of the charts: 6000 is written 6k
export const formatCompactNumber = (value: number) =>
  compact.format(value).replace("K", "k");
