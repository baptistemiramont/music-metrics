import { RankedBy, Recap } from "../../services/apis/recap";
import { formatNumber } from "../../services/numbers";
import { getPercentMore, msToMinutes } from "../../services/stats";
import { compact, getImage } from "../../services/tools";
import { RecapImageData } from "./recapImage";

// The dates of a recap are days of the time zone of the statistics, which the
// server sends as they are: they are written as such, whatever the zone of
// the browser.
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const monthFormat = (month: "short" | "long") =>
  new Intl.DateTimeFormat("en-GB", {
    month,
    year: month === "long" ? "numeric" : undefined,
    timeZone: "UTC",
  });
const shortMonth = monthFormat("short");
const longMonth = monthFormat("long");
const monthDate = ({ year, month }: { year: number; month: number }) =>
  new Date(Date.UTC(year, month - 1, 1));

// "YYYY-MM-DD" as "1 March"
export const formatDay = (day: string) =>
  dayFormat.format(new Date(`${day}T00:00Z`));
// "Mar", or "March 2026" when long
export const formatMonth = (
  month: { year: number; month: number },
  length: "short" | "long",
) => (length === "short" ? shortMonth : longMonth).format(monthDate(month));
export const formatHour = (hour: number) =>
  `${String(hour).padStart(2, "0")}:00`;
export const plural = (count: number, word: string) =>
  `${formatNumber(count)} ${word}${count === 1 ? "" : "s"}`;
export const formatMinutes = (ms: number) =>
  `${formatNumber(msToMinutes(ms))} min`;

export const recapRange = (year: number) =>
  `1 December ${year - 1} to 30 November ${year}`;

// The listens or the minutes, as the recap ranks
export const rankedValue = (
  rankedBy: RankedBy,
  listens: number,
  durationMs: number,
) =>
  rankedBy === "number" ? plural(listens, "listen") : formatMinutes(durationMs);

// "18% of the listens"
export const shareOf = (rankedBy: RankedBy, share: number) =>
  `${Math.round(share * 100)}% of the ${rankedBy === "number" ? "listens" : "time listened"}`;

function comparison(previous: number, now: number) {
  const percent = getPercentMore(previous, now);
  if (percent === 0) {
    return "About the same as last recap";
  }
  return `${formatNumber(Math.abs(percent))}% ${percent > 0 ? "more" : "less"} than last recap`;
}

// What the image of the recap shows
export function imageOf(year: number, recap: Recap): RecapImageData {
  const topAlbum = recap.tops.albums[0]?.album;
  const { longestStreak, goldenHour, busiestDay, previous, rankedBy } = recap;
  return {
    title: `Recap ${year}`,
    subtitle: recapRange(year),
    artists: recap.tops.artists.map(({ artist }) => ({
      name: artist?.name ?? "",
      image: artist?.images[0]?.url,
    })),
    songs: recap.tops.songs.map(({ track, album }) => ({
      name: track?.name ?? "",
      image: album?.images[0]?.url,
    })),
    facts: compact([
      {
        value: formatMinutes(recap.totals.durationMs),
        label: previous
          ? comparison(previous.durationMs, recap.totals.durationMs)
          : "Listened",
      },
      topAlbum
        ? {
            value: topAlbum.name,
            label: "Top album",
            image: getImage(topAlbum),
          }
        : undefined,
      longestStreak
        ? { value: plural(longestStreak.days, "day"), label: "Longest streak" }
        : undefined,
      goldenHour
        ? {
            value: formatHour(goldenHour.hour),
            label: `Golden hour, ${shareOf(rankedBy, goldenHour.share)}`,
          }
        : undefined,
      recap.totals.newArtists > 0
        ? { value: formatNumber(recap.totals.newArtists), label: "New artists" }
        : undefined,
      busiestDay
        ? { value: formatDay(busiestDay.date), label: "Busiest day" }
        : undefined,
    ]),
  };
}
