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

// The listens of a song on the page of its album: all of them, wherever they
// were played from, then those played from the album when they differ. Apart,
// for a narrow screen to show the second under the first.
export const formatListensOnAlbum = (count: number, fromAlbum: number) => [
  `${formatNumber(count)} times`,
  ...(count === fromAlbum
    ? []
    : [`${formatNumber(fromAlbum)} from this album`]),
];
