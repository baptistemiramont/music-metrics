import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { Recap } from "../../services/apis/recap";
import { sharedTexts } from "../../services/sharedTexts";
import { formatDay } from "../../services/statsDays";
import { formatHour, formatMinutes, shareOf, texts } from "./texts";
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
  const t = texts().moments;
  const { count } = sharedTexts();

  return (
    <>
      {busiestDay && (
        <Moment
          title={t.busiestDay}
          value={formatDay(busiestDay.date)}
          legend={`${formatMinutes(busiestDay.durationMs)}, ${count.listens(busiestDay.listens)}`}
        />
      )}
      {longestStreak && (
        <Moment
          title={t.longestStreak}
          value={count.days(longestStreak.days)}
          legend={
            longestStreak.days > 1
              ? t.days(
                  formatDay(longestStreak.start),
                  formatDay(longestStreak.end),
                )
              : formatDay(longestStreak.start)
          }
        />
      )}
      {goldenHour && (
        <Moment
          title={t.goldenHour}
          value={formatHour(goldenHour.hour)}
          legend={shareOf(rankedBy, goldenHour.share)}
        />
      )}
    </>
  );
}
