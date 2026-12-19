import { Grid, Link, Skeleton } from "@mui/material";
import TitleCard from "../../components/TitleCard";
import { ListeningDays } from "../../services/apis/habits";
import { sharedTexts } from "../../services/sharedTexts";
import { Measure } from "../../services/timeline";
import { Moment } from "../Recap/Moments";
import { rankedValue } from "../Recap/texts";
import { formatDate } from "../../services/statsDays";
import { formatDays, formatShare, texts } from "./texts";
import s from "./index.module.css";

interface DayNumbersProps {
  // Null while they load
  days: ListeningDays | null;
  measure: Measure;
  // The period reaches today, which the current streak tells of
  reachesToday: boolean;
  openDay: (day: string) => void;
}

// The busiest day of the period, its streaks and its share of days with a
// listen
export default function DayNumbers({
  days,
  measure,
  reachesToday,
  openDay,
}: DayNumbersProps) {
  const t = texts().dayNumbers;
  const { count } = sharedTexts();
  const titles = [
    t.busiestDay,
    t.longestStreak,
    ...(reachesToday ? [t.currentStreak] : []),
    t.activeDays,
  ];
  const size = { xs: 12, sm: 6, lg: 12 / titles.length };

  if (!days) {
    return titles.map((title) => (
      <Grid key={title} size={size}>
        <TitleCard title={title} className={s.card}>
          <Skeleton width={140} height={44} />
          <Skeleton width={180} />
        </TitleCard>
      </Grid>
    ));
  }

  const { busiestDay, longestStreak, currentStreak, periodDays } = days;
  const active = days.days.length;

  return (
    <>
      <Grid size={size}>
        <Moment
          title={t.busiestDay}
          value={busiestDay ? formatDate(busiestDay.day) : t.none}
          legend={
            busiestDay ? (
              <>
                {rankedValue(
                  measure,
                  busiestDay.listens,
                  busiestDay.durationMs,
                )}
                ,{" "}
                <Link
                  component="button"
                  color="inherit"
                  className={s.inlineLink}
                  onClick={() => openDay(busiestDay.day)}>
                  {t.topSongs}
                </Link>
              </>
            ) : (
              t.nothingPlayed
            )
          }
        />
      </Grid>
      <Grid size={size}>
        <LongestStreak streak={longestStreak} />
      </Grid>
      {reachesToday && (
        <Grid size={size}>
          <Moment
            title={t.currentStreak}
            value={count.days(currentStreak)}
            legend={t.inARowToToday}
          />
        </Grid>
      )}
      <Grid size={size}>
        <Moment
          title={t.activeDays}
          value={formatShare(active, periodDays)}
          legend={t.active(active, periodDays)}
        />
      </Grid>
    </>
  );
}

interface LongestStreakProps {
  streak: ListeningDays["longestStreak"];
}

// The most days in a row with a listen, from the first to the last
export function LongestStreak({ streak }: LongestStreakProps) {
  const t = texts().dayNumbers;
  const { count } = sharedTexts();

  return (
    <Moment
      title={t.longestStreak}
      value={count.days(streak?.days ?? 0)}
      legend={streak ? formatDays(streak.start, streak.end) : t.inARow}
    />
  );
}
