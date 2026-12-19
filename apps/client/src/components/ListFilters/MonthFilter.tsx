import { CalendarMonth } from "@mui/icons-material";
import clsx from "clsx";
import { DateFormatter } from "../../services/date";
import { dateOfMonth, listenedYears } from "../../services/itemHistory";
import s from "./index.module.css";
import { texts } from "./texts";

interface MonthFilterProps {
  // "YYYY-MM", or empty for all months
  month: string;
  onMonth: (month: string) => void;
  // The months listened, by year, the latest first
  years: ReturnType<typeof listenedYears>;
}

// The menu that narrows a list to a month it has listens in, the latest first.
export default function MonthFilter({
  month,
  onMonth,
  years,
}: MonthFilterProps) {
  const t = texts();
  // A month without listens, from a link, stays shown as the one the list is
  // narrowed to.
  const offered = years.some((year) =>
    year.months.some((listened) => listened.month === month),
  );

  return (
    <label className={clsx(s.field, s.month)}>
      <CalendarMonth fontSize="small" />
      <select
        className={s.select}
        value={month}
        aria-label={t.month}
        onChange={(event) => onMonth(event.target.value)}>
        <option value="">{t.allMonths}</option>
        {month && !offered && (
          <option value={month}>
            {DateFormatter.toMonthStringYear(dateOfMonth(month))}
          </option>
        )}
        {years.map(({ year, months }) => (
          <optgroup key={year} label={String(year)}>
            {months.map((listened) => (
              <option key={listened.month} value={listened.month}>
                {t.monthListens(
                  DateFormatter.toMonthString(dateOfMonth(listened.month)),
                  listened.plays,
                )}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
