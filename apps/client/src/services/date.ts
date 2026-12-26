import { Timesplit } from "@music-metrics/contract";
import { currentLocale } from "./language";
import { texts } from "./texts";
import { formatRangeInLetters, formatSinceInLetters } from "./datesInLetters";

export function getAppropriateTimesplitFromRange(start: Date, end: Date) {
  const diff = end.getTime() - start.getTime();
  const days = diff / (1000 * 60 * 60 * 24);
  if (days <= 2) {
    return Timesplit.hour;
  }
  if (days <= 60) {
    return Timesplit.day;
  }
  if (days <= 800) {
    return Timesplit.month;
  }
  return Timesplit.year;
}

// The format chosen for the dates, the language's locale by default
let currentUsedDateFormat: string | undefined;
const dateLocale = () => currentUsedDateFormat ?? currentLocale();

const isLessThanADayOld = (date: Date) =>
  Date.now() - date.getTime() < 1000 * 60 * 60 * 24;

export const DateFormatter = {
  setCurrentUsedDateFormat(format: string) {
    if (format === "default") {
      currentUsedDateFormat = undefined;
    } else {
      currentUsedDateFormat = format;
    }
  },
  fromNumberToHour(hour: number) {
    const d = new Date();
    d.setHours(hour);
    return new Intl.DateTimeFormat(dateLocale(), { hour: "2-digit" }).format(d);
  },
  toMonthString(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(
      date,
    );
  },
  toMonthStringYear(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), {
      month: "long",
      year: "numeric",
    }).format(date);
  },
  // 1 is Monday, 7 is Sunday
  fromIsoWeekday(day: number) {
    // 1 January 2024 was a Monday
    return new Intl.DateTimeFormat(dateLocale(), { weekday: "short" }).format(
      new Date(2024, 0, day),
    );
  },
  toHour(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), { hour: "2-digit" }).format(
      date,
    );
  },
  toYear(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), { year: "numeric" }).format(
      date,
    );
  },
  toShortMonthString(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), { month: "short" }).format(
      date,
    );
  },
  toShortMonthStringYear(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), {
      month: "short",
      year: "numeric",
    }).format(date);
  },
  toShortRange(start: Date, end: Date) {
    const thisYear = new Date().getFullYear();
    const isThisYear =
      start.getFullYear() === thisYear && end.getFullYear() === thisYear;
    return formatRangeInLetters(
      new Intl.DateTimeFormat(dateLocale(), {
        day: "numeric",
        month: "short",
        year: isThisYear ? undefined : "numeric",
      }),
      start,
      end,
    );
  },
  // The whole history, from the month of its first listen to today
  toShortSince(start: Date, end: Date) {
    return formatSinceInLetters(
      new Intl.DateTimeFormat(dateLocale(), {
        month: "short",
        year: "numeric",
      }),
      start,
      end,
    );
  },
  toDayMonth(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), {
      day: "2-digit",
      month: "2-digit",
    }).format(date);
  },
  fromNumberToTime(hour: number) {
    const d = new Date();
    d.setHours(hour, 0);
    return new Intl.DateTimeFormat(dateLocale(), {
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  },
  toMonthYear(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), {
      month: "2-digit",
      year: "numeric",
    }).format(date);
  },
  toDayMonthYear(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  },
  toHourDayMonthYear(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), {
      hour: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  },
  toMinuteHourDayMonthYear(date: Date) {
    return new Intl.DateTimeFormat(dateLocale(), {
      minute: "2-digit",
      hour: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  },
  // Fits next to the title of a song on a phone
  shortListenedAt(date: Date) {
    if (isLessThanADayOld(date)) {
      return DateFormatter.listenedAt(date);
    }
    return DateFormatter.toShortRange(date, date);
  },
  listenedAt(date: Date) {
    if (isLessThanADayOld(date)) {
      return new Intl.DateTimeFormat(dateLocale(), {
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    }
    return new Intl.DateTimeFormat(dateLocale(), {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  },
};

export function intervalToDisplay(start: Date, end: Date) {
  const diff = end.getTime() - start.getTime();
  const days = diff / (1000 * 60 * 60 * 24);

  if (days < 60) {
    return texts().dayRange(
      DateFormatter.toDayMonthYear(start),
      DateFormatter.toDayMonthYear(end),
    );
  }
  return texts().monthRange(
    DateFormatter.toMonthYear(start),
    DateFormatter.toMonthYear(end),
  );
}

export function intervalToHoursAndMinutes(start: Date, end: Date) {
  const minute = 60 * 1000;
  const hour = 60 * minute;
  let diff = end.getTime() - start.getTime();
  const hours = Math.floor(diff / hour);
  diff -= hours * hour;
  const minutes = Math.floor(diff / minute);
  return texts().hoursAndMinutes(hours, minutes);
}
