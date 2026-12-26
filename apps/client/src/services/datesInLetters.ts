import type { Language } from "@music-metrics/contract";
import { languageOf } from "./language.ts";
import { texts } from "./texts.ts";

// The dates with their month in letters, as Intl writes them, but for their
// first day of a month, which French writes as an ordinal, "1er mars", where
// Intl gives "1 mars", and for their ranges and the periods that run to
// today, written in the language of their dates

// The language of the dates a format writes, among those the app speaks
const languageOfFormat = (format: Intl.DateTimeFormat) =>
  languageOf(format.resolvedOptions().locale);

// The parts of a date joined, its first day "1er" when the date is French and
// its month in letters. A date in figures, "01/03/2026", stays as it is.
const withOrdinalFirst = (
  parts: Intl.DateTimeFormatPart[],
  format: Intl.DateTimeFormat,
  language: Language | undefined,
) => {
  const { month } = format.resolvedOptions();
  const ordinal = language === "fr" && (month === "long" || month === "short");
  return parts
    .map(({ type, value }) =>
      ordinal && type === "day" && value === "1" ? "1er" : value,
    )
    .join("");
};

// A date as the format writes it
export const formatInLetters = (format: Intl.DateTimeFormat, date: Date) =>
  withOrdinalFirst(
    format.formatToParts(date),
    format,
    languageOfFormat(format),
  );

// Two dates as the format writes their range. In a language the app speaks,
// the dash between them gives way to its word, "1er au 19 janv." with French
// dates and "1 to 19 Jan" with English ones, whatever the language of the
// interface. In another, the range stays as it is written, with its dash or
// its own word: "1.–19. Jan.", "1 de ene al 19 de dic".
export const formatRangeInLetters = (
  format: Intl.DateTimeFormat,
  start: Date,
  end: Date,
) => {
  const language = languageOfFormat(format);
  const written = withOrdinalFirst(
    format.formatRangeToParts(start, end),
    format,
    language,
  );
  return language
    ? written.replace(/\s*–\s*/, texts(language).rangeSeparator)
    : written;
};

// A period from a month to today, in the language of its dates: "depuis
// janv. 2025" with French dates and "since Jan 2025" with English ones,
// whatever the language of the interface. In a language the app has no word
// for, the months it covers as the format writes them: "Jan. 2025 – Dez.
// 2026".
export const formatSinceInLetters = (
  format: Intl.DateTimeFormat,
  start: Date,
  end: Date,
) => {
  const language = languageOfFormat(format);
  return language
    ? texts(language).since(formatInLetters(format, start))
    : formatRangeInLetters(format, start, end);
};
