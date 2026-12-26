// The artist shares of a period: the series of the chart, each artist with
// its colour, the share of each step that goes to each of them, and the name
// of each step.
import type { SharesOfStep, SharesStep } from "@music-metrics/contract";
import { formatMonth, formatShortDay } from "./statsDays.ts";
import { texts } from "./texts.ts";
import type { Measure } from "./timeline";

// The artists the most listened to over the steps that get a series colour,
// as many as the theme has
export const COLOURED = 8;
// The key of the listening that goes to no artist of the chart
export const OTHERS = "others";
// The other artists, told apart by their tone
const GREYS = [36, 50, 64].map(
  (percent) =>
    `color-mix(in oklab, var(--text-grey) ${percent}%, var(--background))`,
);

// The listens, or the time listened when the account measures it
export const listeningOf = (
  measure: Measure,
  { listens, durationMs }: { listens: number; durationMs: number },
) => (measure === "number" ? listens : durationMs);

// The listening that goes to no artist of the chart, fainter than the artists
export const OTHERS_COLOR =
  "color-mix(in oklab, var(--series-rest) 40%, var(--background))";

export interface ShareSeries {
  id: string;
  name: string;
  color: string;
}

// The artists of the steps in the order they first show, so the newer ones
// stack on top: the COLOURED most listened to over the steps, as the account
// measures it, each with the series colour of its rank, the others grey
export function sharesSeries(
  steps: SharesOfStep[],
  measure: Measure,
): ShareSeries[] {
  const names = new Map<string, string>();
  const totals = new Map<string, number>();
  for (const { artists } of steps) {
    for (const item of artists) {
      names.set(item.id, item.artist.name);
      totals.set(
        item.id,
        (totals.get(item.id) ?? 0) + listeningOf(measure, item),
      );
    }
  }
  // By id when they tie, or their colours would change from a call to another
  const coloured = [...totals.entries()]
    .sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1))
    .slice(0, COLOURED)
    .map(([id]) => id);
  let grey = 0;
  return [...names.entries()].map(([id, name]) => {
    const rank = coloured.indexOf(id);
    return {
      id,
      name,
      color:
        rank >= 0 ? `var(--series-${rank + 1})` : GREYS[grey++ % GREYS.length]!,
    };
  });
}

// The listening of each step shared among the artists of the series and the
// others, in percent, each step at its place
export function sharesData(
  steps: SharesOfStep[],
  series: ShareSeries[],
  measure: Measure,
) {
  return steps.map((step, x) => {
    const whole = listeningOf(measure, step);
    const percent = (part: number) => (whole > 0 ? (100 * part) / whole : 0);
    const row: Record<string, number> = { x };
    let listed = 0;
    for (const { id } of series) {
      const item = step.artists.find((artist) => artist.id === id);
      const part = item ? listeningOf(measure, item) : 0;
      listed += part;
      row[id] = percent(part);
    }
    row[OTHERS] = percent(whole - listed);
    return row;
  });
}

// The name of a step over its column, from its first day, "YYYY-MM-DD": the
// day, the week, the month with its year, or the year
export function stepLabel(step: SharesStep, start: string) {
  const [year, month] = start.split("-").map(Number);
  if (step === "year") {
    return String(year);
  }
  if (step === "month") {
    return formatMonth({ year: year!, month: month! }, "long");
  }
  if (step === "week") {
    return texts().weekOf(formatShortDay(start));
  }
  return formatShortDay(start);
}
