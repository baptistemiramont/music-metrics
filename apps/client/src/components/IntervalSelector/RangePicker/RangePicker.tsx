import { useState } from "react";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import {
  LocalizationProvider,
  DateCalendar,
  PickerDayProps,
} from "@mui/x-date-pickers";
import clsx from "clsx";
import {
  startOfDay,
  startOfWeek,
  startOfMonth,
  startOfYear,
  subDays,
  subWeeks,
  subMonths,
  subYears,
  endOfDay,
  endOfWeek,
  endOfMonth,
  endOfYear,
  subHours,
} from "date-fns";
import { weekStartsOn } from "../../../services/week";
import { MenuItem } from "../../ui/MenuItem/MenuItem";
import { texts } from "../texts";
import s from "./index.module.css";

interface DayProps {
  value: Range;
  date: Date;
  hovering: Date | undefined;
  onHover: (date: Date | undefined) => void;
  onClick: (date: Date) => void;
  outsideCurrentMonth: boolean;
}

export type Range = [Date | undefined, Date | undefined];

function Day({
  date,
  onClick,
  value,
  hovering,
  onHover,
  outsideCurrentMonth,
}: DayProps) {
  const [start, end] = value;

  const hasNoValue = !start && !end;
  const hasBothValue = start && end;
  const isBeingHovered = hovering && hovering.getTime() === date.getTime();
  const isBetweenBothValues =
    hasBothValue &&
    date.getTime() >= start.getTime() &&
    date.getTime() <= end.getTime();
  const isBetweenStartAndHover =
    (start &&
      hovering &&
      start.getTime() <= date.getTime() &&
      date.getTime() <= hovering.getTime()) ||
    (start &&
      hovering &&
      start.getTime() >= date.getTime() &&
      date.getTime() >= hovering.getTime());
  const isStart = start && start.getTime() === date.getTime();
  const isEnd = end && end.getTime() === date.getTime();
  const isBeforeStart = start && start.getTime() > date.getTime();
  const isAfterStart = start && start.getTime() < date.getTime();
  const hoveringIsBeforeStart =
    hovering && start && hovering.getTime() <= start.getTime();
  const hoveringIsAfterStart =
    hovering && start && hovering.getTime() >= start.getTime();

  return (
    <button
      type="button"
      onClick={() => onClick(date)}
      onMouseEnter={() => onHover(date)}
      className={clsx(
        "no-button",
        s.day,
        outsideCurrentMonth && s.outside,
        isBeingHovered &&
          (hasNoValue || (hasBothValue && !isBetweenBothValues)) &&
          s.lonelyHovered,
        isBeingHovered && s.hovering,
        (isBetweenBothValues || (!hasBothValue && isBetweenStartAndHover)) &&
          s.between,
        ((hasBothValue && isStart) ||
          (!hasBothValue && isBeingHovered && isBeforeStart) ||
          (!hasBothValue && isStart && hoveringIsAfterStart)) &&
          s.start,
        ((hasBothValue && isEnd) ||
          (!hasBothValue && isBeingHovered && isAfterStart) ||
          (!hasBothValue && isStart && hoveringIsBeforeStart)) &&
          s.end,
      )}>
      {date.getDate()}
    </button>
  );
}

interface DayWrapperAdditionalProps {
  internSetValue: (newValue: Date) => void;
  rangeValue: Range;
  hover: Date;
  setHover: (newHover: Date | undefined) => void;
}

function DayWrapper({
  day,
  internSetValue,
  rangeValue,
  setHover,
  hover,
  outsideCurrentMonth,
}: PickerDayProps & DayWrapperAdditionalProps) {
  return (
    <Day
      key={day.getTime()}
      outsideCurrentMonth={outsideCurrentMonth ?? false}
      onClick={internSetValue}
      value={rangeValue}
      onHover={setHover}
      hovering={hover}
      date={day}
    />
  );
}

// The ranges offered beside the calendar, their names in the texts
const presets: Array<{
  key: keyof ReturnType<typeof texts>["rangePicker"]["presets"];
  create: () => [start: Date, end: Date];
}> = [
  {
    key: "previousDay",
    create: () => {
      const startOfLastDay = startOfDay(subDays(new Date(), 1));
      return [startOfLastDay, endOfDay(startOfLastDay)];
    },
  },
  {
    key: "previousWeek",
    create: () => {
      const weekOptions = { weekStartsOn: weekStartsOn() };
      const startOfLastWeek = startOfWeek(subWeeks(new Date(), 1), weekOptions);
      return [startOfLastWeek, endOfWeek(startOfLastWeek, weekOptions)];
    },
  },
  {
    key: "previousMonth",
    create: () => {
      const startOfLastMonth = startOfMonth(subMonths(new Date(), 1));
      return [startOfLastMonth, endOfMonth(startOfLastMonth)];
    },
  },
  {
    key: "previousYear",
    create: () => {
      const startOfLastYear = startOfYear(subYears(new Date(), 1));
      return [startOfLastYear, endOfYear(startOfLastYear)];
    },
  },
  { key: "last24Hours", create: () => [subHours(new Date(), 24), new Date()] },
  { key: "last7Days", create: () => [subDays(new Date(), 7), new Date()] },
  { key: "lastMonth", create: () => [subMonths(new Date(), 1), new Date()] },
  { key: "last3Months", create: () => [subMonths(new Date(), 3), new Date()] },
  { key: "lastYear", create: () => [subYears(new Date(), 1), new Date()] },
  { key: "last2Years", create: () => [subYears(new Date(), 2), new Date()] },
  { key: "last10Years", create: () => [subYears(new Date(), 10), new Date()] },
];

interface RangePickerProps {
  value: Range;
  onChange: (newRange: Range) => void;
}

export default function RangePicker({ value, onChange }: RangePickerProps) {
  const [hover, setHover] = useState<Date | undefined>();
  const t = texts().rangePicker;
  // The weeks of the calendar start on the account's day, not the language's
  const locale = {
    ...t.locale,
    options: { ...t.locale.options, weekStartsOn: weekStartsOn() },
  };

  const internSetValue = (date: Date) => {
    const [first, second] = value;
    if (!first) {
      return onChange([date, undefined]);
    }
    if (first && second) {
      return onChange([date, undefined]);
    }
    if (first.getTime() < date.getTime()) {
      return onChange([first, date]);
    }
    return onChange([date, first]);
  };

  return (
    <LocalizationProvider
      dateAdapter={AdapterDateFns}
      adapterLocale={locale}
      localeText={t.localeText}>
      <div className={s.panel}>
        <div className={s.presets}>
          {presets.map((preset) => (
            <MenuItem
              key={preset.key}
              onClick={() => onChange(preset.create())}>
              {t.presets[preset.key]}
            </MenuItem>
          ))}
        </div>
        <DateCalendar
          classes={{ root: s.calendarRoot }}
          value={null}
          slots={{ day: DayWrapper as any }}
          slotProps={{
            day: { hover, internSetValue, setHover, rangeValue: value } as any,
          }}
        />
      </div>
    </LocalizationProvider>
  );
}
