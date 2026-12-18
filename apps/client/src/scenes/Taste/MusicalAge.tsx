import { Skeleton } from "@mui/material";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { ReleaseYear } from "../../services/apis/taste";
import { medianYear, musicalAge, REMINISCENCE_AGE } from "../../services/taste";
import { Measure } from "../../services/timeline";
import { texts } from "./texts";
import s from "./index.module.css";

interface MusicalAgeProps {
  // Null while they load
  years: ReleaseYear[] | null;
  measure: Measure;
  // The year the musical age is told in, the one the period ends in
  year: number;
}

// The age of someone who was 17 in the median release year of the period
export default function MusicalAge({ years, measure, year }: MusicalAgeProps) {
  const median = years ? medianYear(years, measure) : undefined;
  const t = texts().musicalAge;

  return (
    <TitleCard
      title={t.title}
      className={s.card}
      info={t.info(REMINISCENCE_AGE)}>
      {years === null ? (
        <>
          <Skeleton width={120} height={56} />
          <Skeleton width={200} />
        </>
      ) : median === undefined ? (
        <Text size="normal" greyed>
          {t.empty}
        </Text>
      ) : (
        <>
          <div className={s.age}>
            <strong className={s.number}>{musicalAge(median, year)}</strong>
            <span className={s.unit}>{t.unit}</span>
          </div>
          <p className={s.median}>{t.median(measure, median)}</p>
        </>
      )}
    </TitleCard>
  );
}
