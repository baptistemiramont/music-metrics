import type { Counts, ReleaseYear } from "@music-metrics/contract";
import type { Measure } from "./timeline";
import { texts } from "./texts.ts";

// People tend to love most the music of their late teens: the median release
// year of the listens hints at the year someone was this old.
export const REMINISCENCE_AGE = 17;

// The decades of the chart of decades, the older ones put together.
const DECADES_SHOWN = 4;
const MINUTE_MS = 60_000;

// What counts weigh: their listens, or their time when the account measures
// time.
const weightOf = ({ count, duration_ms }: Counts, measure: Measure) =>
  measure === "number" ? count : duration_ms;

// A percentage with one decimal.
const percent = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;

// The share of the whole that the part takes, in percent with one decimal, by
// listens or by time as the account measures.
export const shareOf = (part: Counts, whole: Counts, measure: Measure) =>
  percent(weightOf(part, measure), weightOf(whole, measure));

// The release year by which half the listens came out, or half the time
// listened, none without a listen of a known year. The years come oldest
// first.
export function medianYear(years: ReleaseYear[], measure: Measure) {
  const total = years.reduce((sum, year) => sum + weightOf(year, measure), 0);
  let cumulated = 0;
  return years.find((year) => {
    cumulated += weightOf(year, measure);
    return cumulated >= total / 2;
  })?.year;
}

// The age, in the given year, of someone who was REMINISCENCE_AGE in the
// median release year, never younger.
export const musicalAge = (median: number, year: number) =>
  Math.max(REMINISCENCE_AGE, year - median + REMINISCENCE_AGE);

// Every year from the first to the last release year, with its listens or its
// minutes, at 0 when nothing listened to came out then.
export function everyYear(years: ReleaseYear[], measure: Measure) {
  const first = years[0]?.year;
  const last = years.at(-1)?.year;
  if (first === undefined || last === undefined) {
    return [];
  }
  const byYear = new Map(years.map((year) => [year.year, year]));
  return Array.from({ length: last - first + 1 }, (_, index) => {
    const year = byYear.get(first + index);
    const weight = year ? weightOf(year, measure) : 0;
    return {
      x: first + index,
      y: measure === "number" ? weight : Math.floor(weight / MINUTE_MS),
    };
  });
}

const decadeOf = (year: number) => Math.floor(year / 10) * 10;

// The share of each step, in percent, that each of the latest decades
// listened to takes, and the older ones together. The decades come oldest
// first, as they stack from the bottom.
export function decadesOverTime(steps: ReleaseYear[][], measure: Measure) {
  const listened = [
    ...new Set(steps.flat().map((year) => decadeOf(year.year))),
  ].sort((a, b) => a - b);
  const shown = listened.slice(-DECADES_SHOWN);
  const t = texts();
  const older = t.beforeDecade(shown[0]!);
  const nameOf = (decade: number) =>
    shown.includes(decade) ? t.decade(decade) : older;
  const decades = [
    ...(listened.length > shown.length ? [older] : []),
    ...shown.map(nameOf),
  ];

  const shares = steps.map((years) => {
    const total = years.reduce((sum, year) => sum + weightOf(year, measure), 0);
    const weights = Object.fromEntries(decades.map((name) => [name, 0]));
    for (const year of years) {
      const name = nameOf(decadeOf(year.year));
      weights[name] = (weights[name] ?? 0) + weightOf(year, measure);
    }
    return Object.fromEntries(
      decades.map((name) => [name, percent(weights[name] ?? 0, total)]),
    );
  });
  return { decades, shares };
}
