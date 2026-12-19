import { currentLanguage, currentLocale } from "./language.ts";
import { formatInLetters } from "./datesInLetters.ts";

// The days of the statistics are days of their time zone, which the server
// sends as they are ("YYYY-MM-DD"): they are written as such, whatever the
// zone of the browser. English writes the day before the month, as it always
// has here, French as its locale does, the first of a month "1er".

const formats = new Map<string, Intl.DateTimeFormat>();
const formatted = (date: Date, options: Intl.DateTimeFormatOptions) => {
  const locale = currentLanguage() === "en" ? "en-GB" : currentLocale();
  const key = `${locale} ${JSON.stringify(options)}`;
  let format = formats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
    formats.set(key, format);
  }
  return formatInLetters(format, date);
};

const dayDate = (day: string) => new Date(`${day}T00:00Z`);

// "YYYY-MM-DD" as "1 March 2026"
export const formatDate = (day: string) =>
  formatted(dayDate(day), { day: "numeric", month: "long", year: "numeric" });

// "YYYY-MM-DD" as "Sunday 1 March 2026"
export const formatLongDate = (day: string) =>
  formatted(dayDate(day), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

// "YYYY-MM-DD" as "1 March"
export const formatDay = (day: string) =>
  formatted(dayDate(day), { day: "numeric", month: "long" });

// "Mar", or "March 2026" when long
export const formatMonth = (
  { year, month }: { year: number; month: number },
  length: "short" | "long",
) =>
  formatted(new Date(Date.UTC(year, month - 1, 1)), {
    month: length,
    year: length === "long" ? "numeric" : undefined,
  });

// A release date as Spotify gives it, to the day, the month or the year
// ("2026-03-06", "2026-03", "2026"), as "6 Mar", the year written out of the
// current one ("6 Mar 2025"), "March 2026" or "2026"
export const formatRelease = (
  released: string,
  thisYear = new Date().getFullYear(),
) => {
  const [year, month, day] = released.split("-");
  return {
    toTheDay: day !== undefined,
    date: day
      ? formatted(dayDate(released), {
          day: "numeric",
          month: "short",
          year: Number(year) === thisYear ? undefined : "numeric",
        })
      : month
        ? formatMonth({ year: Number(year), month: Number(month) }, "long")
        : released,
  };
};
