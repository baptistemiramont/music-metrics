import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { Recap } from "../../services/apis/recap";
import { plural } from "../../services/numbers";
import { formatDay, formatHour, formatMinutes, shareOf } from "./texts";
import s from "./index.module.css";

interface MomentProps {
  title: string;
  value: string;
  legend: React.ReactNode;
}

// A number of the listening, as the recap and the habits tell it
export function Moment({ title, value, legend }: MomentProps) {
  return (
    <TitleCard title={title} className={s.card}>
      <strong className={s.moment}>{value}</strong>
      <Text size="normal" greyed element="div">
        {legend}
      </Text>
    </TitleCard>
  );
}

interface MomentsProps {
  recap: Recap;
}

// The busiest day, the longest streak and the golden hour of the recap
export default function Moments({ recap }: MomentsProps) {
  const { busiestDay, longestStreak, goldenHour, rankedBy } = recap;

  return (
    <>
      {busiestDay && (
        <Moment
          title="Busiest day"
          value={formatDay(busiestDay.date)}
          legend={`${formatMinutes(busiestDay.durationMs)}, ${plural(busiestDay.listens, "listen")}`}
        />
      )}
      {longestStreak && (
        <Moment
          title="Longest streak"
          value={plural(longestStreak.days, "day")}
          legend={
            longestStreak.days > 1
              ? `${formatDay(longestStreak.start)} to ${formatDay(longestStreak.end)}`
              : formatDay(longestStreak.start)
          }
        />
      )}
      {goldenHour && (
        <Moment
          title="Golden hour"
          value={formatHour(goldenHour.hour)}
          legend={shareOf(rankedBy, goldenHour.share)}
        />
      )}
    </>
  );
}
