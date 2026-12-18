import { Grid, Link, Skeleton } from "@mui/material";
import TitleCard from "../../components/TitleCard";
import { ListeningDays } from "../../services/apis/habits";
import { formatNumber, plural } from "../../services/numbers";
import { Measure } from "../../services/timeline";
import { Moment } from "../Recap/Moments";
import { rankedValue } from "../Recap/texts";
import { formatDate, formatDays, formatShare } from "./texts";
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
  const titles = [
    "Busiest day",
    "Longest streak",
    ...(reachesToday ? ["Current streak"] : []),
    "Active days",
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
          title="Busiest day"
          value={busiestDay ? formatDate(busiestDay.day) : "None"}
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
                  its top songs
                </Link>
              </>
            ) : (
              "Nothing played in this period"
            )
          }
        />
      </Grid>
      <Grid size={size}>
        <Moment
          title="Longest streak"
          value={plural(longestStreak?.days ?? 0, "day")}
          legend={
            longestStreak
              ? formatDays(longestStreak.start, longestStreak.end)
              : "Days in a row with a listen"
          }
        />
      </Grid>
      {reachesToday && (
        <Grid size={size}>
          <Moment
            title="Current streak"
            value={plural(currentStreak, "day")}
            legend="Days in a row with a listen, up to today"
          />
        </Grid>
      )}
      <Grid size={size}>
        <Moment
          title="Active days"
          value={formatShare(active, periodDays)}
          legend={`${formatNumber(active)} of ${plural(periodDays, "day")} with a listen`}
        />
      </Grid>
    </>
  );
}
