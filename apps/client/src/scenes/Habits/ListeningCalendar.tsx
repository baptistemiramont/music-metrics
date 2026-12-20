import { MenuItem, Select, Skeleton } from "@mui/material";
import { useLayoutEffect, useRef, useState } from "react";
import TitleCard from "../../components/TitleCard";
import { ListeningDay, ListeningDays } from "../../services/apis/habits";
import { calendarOf, calendarYears } from "../../services/calendar";
import { Measure } from "../../services/timeline";
import { formatDate, formatMonth } from "../../services/statsDays";
import { weekdaysFrom, weekStartsOn } from "../../services/week";
import { rankedValue } from "../Recap/texts";
import { LevelsLegend } from "./Legends";
import { measuredOf, texts } from "./texts";
import s from "./index.module.css";

// A month named less than this many weeks before the next is not
const MONTH_LABEL_WEEKS = 3;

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

  // On a narrow screen the year scrolls sideways: it starts at its last day
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth });
  }, [year, days]);

  const labelOf = (day: string, listened: ListeningDay | undefined) =>
    t.day(
      formatDate(day),
      listened && rankedValue(measure, listened.listens, listened.durationMs),
    );
  const months = (calendar?.months ?? []).filter(
    (month, i, all) =>
      (all[i + 1]?.week ?? Infinity) - month.week >= MONTH_LABEL_WEEKS,
  );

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
          <div className={s.calendarScroll} ref={scroller}>
            <div
              className={s.calendar}
              style={{
                gridTemplateColumns: `auto repeat(${calendar.weeks.length}, minmax(var(--cell), 1fr))`,
                // The weeks at their narrowest, beside the weekdays
                minWidth: `calc(${calendar.weeks.length} * (var(--cell) + var(--gap)) + 32px)`,
              }}>
              {months.map(({ year: y, month, week }) => (
                <span
                  key={`${y}-${month}`}
                  className={s.month}
                  style={{ gridRow: 1, gridColumn: week + 2 }}>
                  {formatMonth({ year: y, month }, "short")}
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
              {calendar.weeks.flatMap((week, w) =>
                week.map((cell, weekday) => {
                  if (!cell) {
                    return null;
                  }
                  const position = { gridRow: weekday + 2, gridColumn: w + 2 };
                  const listened = byDay.get(cell.day);
                  const label = labelOf(cell.day, listened);
                  return listened ? (
                    <button
                      key={cell.day}
                      type="button"
                      className={s.cell}
                      data-level={cell.level}
                      style={position}
                      title={label}
                      aria-label={t.open(label)}
                      onClick={() => openDay(cell.day)}
                    />
                  ) : (
                    <span
                      key={cell.day}
                      className={s.cell}
                      data-level={0}
                      style={position}
                      title={label}
                    />
                  );
                }),
              )}
            </div>
          </div>
          <LevelsLegend />
        </>
      )}
    </TitleCard>
  );
}
