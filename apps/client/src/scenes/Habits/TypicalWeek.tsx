import { Skeleton, Tab, Tabs } from "@mui/material";
import clsx from "clsx";
import { useState } from "react";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { ComparedHour, TypicalWeek as Week } from "../../services/apis/habits";
import { levelsAmong } from "../../services/calendar";
import { formatNumber } from "../../services/numbers";
import { sharedTexts } from "../../services/sharedTexts";
import { Measure } from "../../services/timeline";
import { weekdaysFrom, weekStartsOn } from "../../services/week";
import { formatHour, rankedValue } from "../Recap/texts";
import { LevelsLegend, SeriesLegend } from "./Legends";
import { formatShare, measuredOf, texts, weekSummary } from "./texts";
import s from "./index.module.css";

const VIEWS = ["period", "usual"] as const;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const hourKey = (weekday: number, hour: number) => `${weekday}-${hour}`;
// An hour gets its full colour at MAX_RATIO times its usual listens or at a
// MAX_RATIO-th of them
const MAX_RATIO = 4;

// Warm above the usual, cool under it
const colorOf = (ratio: number) => {
  const strength = Math.min(1, Math.abs(Math.log(ratio)) / Math.log(MAX_RATIO));
  const pole = ratio > 1 ? "var(--series-3)" : "var(--series-2)";
  return `color-mix(in oklab, ${pole} ${Math.round(30 + 70 * strength)}%, var(--hover))`;
};

interface Cell {
  // Shaded as the calendar shades a day, or in a colour of its own
  level?: number;
  color?: string;
  label: string;
}

// The hours of the days of the week, from its first day, each cell told by
// its label
function WeekGrid({ cell }: { cell: (weekday: number, hour: number) => Cell }) {
  const t = texts().week;
  const weekdays = weekdaysFrom(weekStartsOn());
  return (
    <div className={s.week}>
      {HOURS.filter((hour) => hour % 3 === 0).map((hour) => (
        <span
          key={hour}
          className={clsx(s.weekHour, hour % 6 !== 0 && s.minorHour)}
          style={{ gridRow: 1, gridColumn: `${hour + 2} / span 3` }}>
          {formatHour(hour)}
        </span>
      ))}
      {weekdays.map((weekday, row) => (
        <span
          key={weekday}
          className={s.weekday}
          style={{ gridRow: row + 2, gridColumn: 1 }}>
          {t.weekdays[weekday - 1]}
        </span>
      ))}
      {weekdays.flatMap((weekday, row) =>
        HOURS.map((hour) => {
          const { level, color, label } = cell(weekday, hour);
          return (
            <span
              key={hourKey(weekday, hour)}
              className={s.cell}
              data-level={level}
              style={{
                gridRow: row + 2,
                gridColumn: hour + 2,
                backgroundColor: color,
              }}
              title={label}
            />
          );
        }),
      )}
    </div>
  );
}

interface TypicalWeekProps {
  // Null while it loads
  week: Week | null;
  measure: Measure;
}

// The listening of each hour of each weekday of the period, as the account
// measures it, or against the usual week in listens
export default function TypicalWeek({ week, measure }: TypicalWeekProps) {
  const t = texts().week;
  const [view, setView] = useState<(typeof VIEWS)[number]>("period");
  const usual = view === "usual" ? week?.usual : null;
  const when = (weekday: number, hour: number) =>
    [t.weekdays[weekday - 1]!, formatHour(hour)] as const;

  let body;
  if (week === null) {
    body = <Skeleton variant="rounded" height={200} />;
  } else if (week.hours.length === 0) {
    body = (
      <Text size="normal" greyed>
        {texts().dayNumbers.nothingPlayed}
      </Text>
    );
  } else if (usual) {
    const byHour = new Map<string, ComparedHour>(
      usual.hours.map((hour) => [hourKey(hour.weekday, hour.hour), hour]),
    );
    const about = (expected: number) => formatNumber(Math.round(expected));
    body = (
      <>
        <Text element="p" size="normal" className={s.weekSummary}>
          {weekSummary(usual.more, usual.fewer)}
        </Text>
        <WeekGrid
          cell={(weekday, hour) => {
            const { listens, expected, ratio, tooFew } = byHour.get(
              hourKey(weekday, hour),
            )!;
            const at = [
              ...when(weekday, hour),
              sharedTexts().count.listens(listens),
            ] as const;
            let label;
            if (ratio !== null) {
              label = t.standsOut(
                ...at,
                about(expected),
                // No times of the usual without any listen
                listens > 0 ? formatNumber(Math.round(ratio * 10) / 10) : null,
              );
            } else if (tooFew) {
              label = t.tooFew(...at);
            } else {
              label = t.asUsual(...at, about(expected));
            }
            return {
              color: ratio === null ? "var(--hover)" : colorOf(ratio),
              label,
            };
          }}
        />
        <SeriesLegend
          className={s.weekLegend}
          series={[
            { key: "less", name: t.less, color: colorOf(1 / MAX_RATIO) },
            { key: "same", name: t.same, color: "var(--hover)" },
            { key: "more", name: t.more, color: colorOf(MAX_RATIO) },
          ]}
        />
      </>
    );
  } else {
    const byHour = new Map(
      week.hours.map((hour) => [hourKey(hour.weekday, hour.hour), hour]),
    );
    const total = week.hours.reduce(
      (sum, hour) => sum + measuredOf(measure, hour),
      0,
    );
    const levelOf = levelsAmong(
      week.hours.map((hour) => measuredOf(measure, hour)),
    );
    body = (
      <>
        <WeekGrid
          cell={(weekday, hour) => {
            const listened = byHour.get(hourKey(weekday, hour));
            if (!listened) {
              return { level: 0, label: t.nothingAt(...when(weekday, hour)) };
            }
            const value = measuredOf(measure, listened);
            return {
              level: levelOf(value),
              label: t.hour(
                ...when(weekday, hour),
                rankedValue(measure, listened.listens, listened.durationMs),
                formatShare(value, total),
              ),
            };
          }}
        />
        <LevelsLegend />
      </>
    );
  }

  return (
    <TitleCard
      title={t.title}
      info={t.info}
      right={
        week?.usual && (
          <Tabs
            value={view}
            onChange={(_, value) => setView(value)}
            textColor="secondary"
            className={s.tabs}>
            {VIEWS.map((name) => (
              <Tab
                key={name}
                label={t.tabs[name]}
                value={name}
                className={s.tab}
              />
            ))}
          </Tabs>
        )
      }
      wrapRight>
      {body}
    </TitleCard>
  );
}
