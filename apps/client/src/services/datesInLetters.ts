// The dates with their month in letters, as Intl writes them, but for their
// first day of a month, which French writes as an ordinal, "1er mars", where
// Intl gives "1 mars"

// The parts of a date joined, its first day "1er" when the format is French
// and writes the month in letters. A date in figures, "01/03/2026", stays as
// it is.
const withOrdinalFirst = (
  parts: Intl.DateTimeFormatPart[],
  format: Intl.DateTimeFormat,
) => {
  const { locale, month } = format.resolvedOptions();
  const ordinal =
    new Intl.Locale(locale).language === "fr" &&
    (month === "long" || month === "short");
  return parts
    .map(({ type, value }) =>
      ordinal && type === "day" && value === "1" ? "1er" : value,
    )
    .join("");
};

// A date as the format writes it
export const formatInLetters = (format: Intl.DateTimeFormat, date: Date) =>
  withOrdinalFirst(format.formatToParts(date), format);

// Two dates as the format writes their range, the dash between them replaced
// by the separator of the language: "1er au 19 janv."
export const formatRangeInLetters = (
  format: Intl.DateTimeFormat,
  start: Date,
  end: Date,
  separator: string,
) =>
  withOrdinalFirst(format.formatRangeToParts(start, end), format).replace(
    /\s*–\s*/,
    separator,
  );
