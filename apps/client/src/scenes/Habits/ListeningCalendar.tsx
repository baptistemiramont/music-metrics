import { MenuItem, Select, Skeleton } from "@mui/material";
import { useLayoutEffect, useRef, useState } from "react";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { ListeningDay, ListeningDays } from "../../services/apis/habits";
import { calendarOf, calendarYears } from "../../services/calendar";
import { Measure } from "../../services/timeline";
import { formatMonth, rankedValue } from "../Recap/texts";
import { formatDate, measuredOf } from "./texts";
import s from "./index.module.css";

// The weekdays named beside the calendar, from Sunday
const WEEKDAYS = ["", "Mon", "", "Wed", "", "Fri", ""];
const LEVELS = [0, 1, 2, 3, 4];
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
      ? calendarOf(days.from, days.to, year, values)
      : null;

  // On a narrow screen the year scrolls sideways: it starts at its last day
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth });
  }, [year, days]);

  const labelOf = (day: string, listened: ListeningDay | undefined) =>
    `${formatDate(day)}: ${
      listened
        ? rankedValue(measure, listened.listens, listened.durationMs)
        : "nothing played"
    }`;
  const months = (calendar?.months ?? []).filter(
    (month, i, all) =>
      (all[i + 1]?.week ?? Infinity) - month.week >= MONTH_LABEL_WEEKS,
  );

  return (
    <TitleCard
      title="Calendar"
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
              {WEEKDAYS.map((name, weekday) => (
                <span
                  key={weekday}
                  className={s.weekday}
                  style={{ gridRow: weekday + 2, gridColumn: 1 }}>
                  {name}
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
                      aria-label={`${label}, see its top songs`}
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
          <div className={s.legend}>
            <Text size="small" greyed>
              Less
            </Text>
            {LEVELS.map((level) => (
              <span key={level} className={s.cell} data-level={level} />
            ))}
            <Text size="small" greyed>
              More
            </Text>
          </div>
        </>
      )}
    </TitleCard>
  );
}
