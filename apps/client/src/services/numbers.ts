const full = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});

// The app is in English only, whatever the format chosen for the dates.
export const formatNumber = (value: number) => full.format(value);

export const formatPercent = (value: number) => `${value}%`;

// For the axes of the charts: 6000 is written 6k
export const formatCompactNumber = (value: number) =>
  compact.format(value).replace("K", "k");
