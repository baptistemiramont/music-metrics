import { MenuItem, Select, Skeleton } from "@mui/material";
import { ReactNode, useLayoutEffect, useRef, useState } from "react";
import { ListeningDay, ListeningDays } from "@music-metrics/contract";
import TitleCard from "../../components/TitleCard";
import {
  Calendar,
  CalendarCell,
  calendarOf,
  calendarYears,
  weeksRunInRows,
} from "../../services/calendar";
import { Measure } from "../../services/timeline";
import {
  formatDate,
  formatMonth,
  formatShortDay,
} from "../../services/statsDays";
import { weekdaysFrom, weekStartsOn } from "../../services/week";
import { rankedValue } from "../Recap/texts";
import { LevelsLegend } from "./Legends";
import { measuredOf, texts } from "./texts";
import s from "./index.module.css";

// A month named less than this many weeks before the next is not
const MONTH_LABEL_WEEKS = 3;

interface DayProps {
  cell: CalendarCell;
  // Undefined without listening
  listened: ListeningDay | undefined;
  measure: Measure;
  openDay: (day: string) => void;
  // From 1, on the grid of the calendar
  row: number;
  column: number;
  children?: ReactNode;
}

// A day, which opens its top songs when it has some
function Day({
  cell,
  listened,
  measure,
  openDay,
  row,
  column,
  children,
}: DayProps) {
  const t = texts().calendar;
  const label = t.day(
    formatDate(cell.day),
    listened && rankedValue(measure, listened.listens, listened.durationMs),
  );
  const position = { gridRow: row, gridColumn: column };
  return listened ? (
    <button
      type="button"
      className={s.cell}
      data-level={cell.level}
      style={position}
      title={label}
      aria-label={t.open(label)}
      onClick={() => openDay(cell.day)}>
      {children}
    </button>
  ) : (
    <span className={s.cell} data-level={0} style={position} title={label}>
      {children}
    </span>
  );
}

interface WeeksProps {
  calendar: Calendar;
  byDay: Map<string, ListeningDay>;
  measure: Measure;
  openDay: (day: string) => void;
}

// A column per week, the months above, for up to a year
function WeeksInColumns({ calendar, byDay, measure, openDay }: WeeksProps) {
  const t = texts().calendar;

  // On a narrow screen the year scrolls sideways: it starts at its last day
  const scroller = useRef<HTMLDivElement>(null);
  const { weeks } = calendar;
  const lastDay = weeks.at(-1)?.findLast((cell) => cell !== null)?.day;
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth });
  }, [lastDay, weeks.length]);

  const months = calendar.months.filter(
    (month, i, all) =>
      (all[i + 1]?.week ?? Infinity) - month.week >= MONTH_LABEL_WEEKS,
  );

  return (
    <div className={s.calendarScroll} ref={scroller}>
      <div
        className={s.calendar}
        style={{
          gridTemplateColumns: `auto repeat(${weeks.length}, minmax(var(--cell), var(--widest-cell)))`,
          // The weeks at their narrowest, beside the weekdays
          minWidth: `calc(${weeks.length} * (var(--cell) + var(--gap)) + var(--weekdays))`,
        }}>
        {months.map(({ year, month, week }) => (
          <span
            key={`${year}-${month}`}
            className={s.month}
            style={{ gridRow: 1, gridColumn: week + 2 }}>
            {formatMonth({ year, month }, "short")}
          </span>
        ))}
        {weekdaysFrom(weekStartsOn()).map((weekday, row) => (
          <span
            key={weekday}
            className={s.weekday}
            style={{ gridRow: row + 2, gridColumn: 1 }}>
            {t.weekdays[weekday - 1]}
          </span>
        ))}
        {weeks.flatMap((week, w) =>
          week.map(
            (cell, weekday) =>
              cell && (
                <Day
                  key={cell.day}
                  cell={cell}
                  listened={byDay.get(cell.day)}
                  measure={measure}
                  openDay={openDay}
                  row={weekday + 2}
                  column={w + 2}
                />
              ),
          ),
        )}
      </div>
    </div>
  );
}

// A row per week, each day with its number, for a few weeks
function WeeksInRows({ calendar, byDay, measure, openDay }: WeeksProps) {
  const { weekdays } = texts().week;

  return (
    <div className={s.wallCalendar}>
      {weekdaysFrom(weekStartsOn()).map((weekday, column) => (
        <span
          key={weekday}
          className={s.wallWeekday}
          style={{ gridRow: 1, gridColumn: column + 1 }}>
          {weekdays[weekday - 1]}
        </span>
      ))}
      {calendar.weeks.flatMap((week, w) =>
        week.map(
          (cell, weekday) =>
            cell && (
              <Day
                key={cell.day}
                cell={cell}
                listened={byDay.get(cell.day)}
                measure={measure}
                openDay={openDay}
                row={w + 2}
                column={weekday + 1}>
                {/* The month where it starts */}
                {cell.startsMonth
                  ? formatShortDay(cell.day)
                  : Number(cell.day.slice(8))}
              </Day>
            ),
        ),
      )}
    </div>
  );
}

interface ListeningCalendarProps {
  // Null while they load
  days: ListeningDays | null;
  measure: Measure;
  openDay: (day: string) => void;
}

// A cell per day of the period, a year at a time, shaded by its listening
export default function ListeningCalendar({
  days,
  measure,
  openDay,
}: ListeningCalendarProps) {
  const t = texts().calendar;
  const years =
    days && days.from <= days.to ? calendarYears(days.from, days.to) : [];
  const [chosen, setChosen] = useState<number>();
  const year =
    chosen !== undefined && years.includes(chosen) ? chosen : years[0];

  const byDay = new Map((days?.days ?? []).map((day) => [day.day, day]));
  const values = Object.fromEntries(
    [...byDay.values()].map((day) => [day.day, measuredOf(measure, day)]),
  );
  const calendar =
    days && year !== undefined
      ? calendarOf(days.from, days.to, year, values, weekStartsOn())
      : null;

  const Weeks =
    calendar && weeksRunInRows(calendar) ? WeeksInRows : WeeksInColumns;

  return (
    <TitleCard
      title={t.title}
      right={
        years.length > 1 && (
          <Select
            size="small"
            value={year}
            onChange={(event) => setChosen(Number(event.target.value))}>
            {years.map((y) => (
              <MenuItem key={y} value={y}>
                {y}
              </MenuItem>
            ))}
          </Select>
        )
      }>
      {!days || !calendar ? (
        <Skeleton variant="rounded" height={140} />
      ) : (
        <>
          <Weeks
            calendar={calendar}
            byDay={byDay}
            measure={measure}
            openDay={openDay}
          />
          <LevelsLegend />
        </>
      )}
    </TitleCard>
  );
}
