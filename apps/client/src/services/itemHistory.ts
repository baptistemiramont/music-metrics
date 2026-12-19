// The history of an artist, an album or a song: their listens, all of them or
// those of one month, at /<artist|album|song>/:id/history?month=YYYY-MM. Pure,
// for the tests to load it as it is.

import { monthKey } from "./timeline.ts";

export type HistoryItem = "artist" | "album" | "song";

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

// The month an address names, "YYYY-MM", when it names one
export function monthOfAddress(query: URLSearchParams) {
  const month = query.get("month");
  return month && MONTH.test(month) ? month : undefined;
}

// The months listened, as the timeline of the item counts them, by year and
// the latest first, each "YYYY-MM" with its plays
export function listenedYears(
  months: { _id: { year: number; month: number }; plays: number }[],
) {
  const years = new Map<number, { month: string; plays: number }[]>();
  [...months].reverse().forEach(({ _id, plays }) => {
    const listened = { month: monthKey(_id), plays };
    years.set(_id.year, [...(years.get(_id.year) ?? []), listened]);
  });
  return [...years].map(([year, listened]) => ({ year, months: listened }));
}

// The first day of a month, "YYYY-MM", to write its name
export function dateOfMonth(month: string) {
  const [year, number] = month.split("-").map(Number);
  return new Date(year!, number! - 1, 1);
}

// The address of the listens of an item, of one month when one is given
export const historyPath = (item: HistoryItem, id: string, month?: string) =>
  `/${item}/${id}/history${month ? `?month=${month}` : ""}`;
