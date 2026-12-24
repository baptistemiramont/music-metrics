// A recap year: the twelve months from one 1 December to the next, named
// after the year they end in, in the time zone of the statistics. Pure, for
// the tests to load it as it is.

const DECEMBER = 11;

// The date and time this instant reads in the time zone.
function localParts(instant: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  return {
    year: part("year"),
    month: part("month") - 1,
    day: part("day"),
    hour: part("hour"),
    minute: part("minute"),
    second: part("second"),
  };
}

// How far ahead of UTC the time zone is at this instant, in milliseconds.
function offsetAt(instant: number, timezone: string) {
  const local = localParts(new Date(instant), timezone);
  const asUtc = Date.UTC(
    local.year,
    local.month,
    local.day,
    local.hour,
    local.minute,
    local.second,
  );
  return asUtc - Math.floor(instant / 1000) * 1000;
}

// Midnight of this day, "YYYY-MM-DD", in the time zone, as an instant. The
// offset is read again at the instant found, in case it differs there.
export function midnightOf(day: string, timezone: string) {
  const midnight = Date.parse(`${day}T00:00:00Z`);
  const guess = midnight - offsetAt(midnight, timezone);
  return new Date(midnight - offsetAt(guess, timezone));
}

const firstOfDecember = (year: number, timezone: string) =>
  midnightOf(`${year}-12-01`, timezone);

// The recap year named after this year: from its start, included, to its
// end, excluded.
export const recapBounds = (year: number, timezone: string) => ({
  start: firstOfDecember(year - 1, timezone),
  end: firstOfDecember(year, timezone),
});

// The recap year this instant falls in: December belongs to the next one.
export function recapYearOf(instant: Date, timezone: string) {
  const { year, month } = localParts(instant, timezone);
  return month === DECEMBER ? year + 1 : year;
}

// The recaps that can be read now, the latest first: from the recap year of
// the first listen to the last one over, a recap opening on 1 December.
export function openRecapYears(
  firstListenedAt: Date | undefined,
  now: Date,
  timezone: string,
) {
  if (!firstListenedAt) {
    return [];
  }
  const first = recapYearOf(firstListenedAt, timezone);
  const years: number[] = [];
  for (let year = recapYearOf(now, timezone) - 1; year >= first; year -= 1) {
    years.push(year);
  }
  return years;
}
