import { Listened } from "../../services/apis/recap";
import { formatPercent } from "../../services/numbers";
import { Measure } from "../../services/timeline";

// The days of the habits are days of the time zone of the statistics, which
// the server sends as they are: they are written as such, whatever the zone
// of the browser, as those of a recap are.
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// "YYYY-MM-DD" as "1 March 2026"
export const formatDate = (day: string) =>
  dateFormat.format(new Date(`${day}T00:00Z`));

// "5 March 2026 to 9 March 2026", or the day alone
export const formatDays = (start: string, end: string) =>
  start === end
    ? formatDate(start)
    : `${formatDate(start)} to ${formatDate(end)}`;

// The listens or the time of a day or an item, as the account measures them
export const measuredOf = (
  measure: Measure,
  { listens, durationMs }: Listened,
) => (measure === "number" ? listens : durationMs);

// "14%", 0% of nothing
export const formatShare = (part: number, whole: number) =>
  formatPercent(whole > 0 ? Math.round((100 * part) / whole) : 0);
