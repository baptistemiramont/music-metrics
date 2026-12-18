import { Skeleton } from "@mui/material";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { ReleaseYear } from "../../services/apis/taste";
import { medianYear, musicalAge, REMINISCENCE_AGE } from "../../services/taste";
import { Measure } from "../../services/timeline";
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

  return (
    <TitleCard
      title="Musical age"
      className={s.card}
      info={`The age of someone who was ${REMINISCENCE_AGE} in the median release year of your listens: the music of our late teens is the one we tend to love most`}>
      {years === null ? (
        <>
          <Skeleton width={120} height={56} />
          <Skeleton width={200} />
        </>
      ) : median === undefined ? (
        <Text size="normal" greyed>
          No release year known for this period
        </Text>
      ) : (
        <>
          <div className={s.age}>
            <strong className={s.number}>{musicalAge(median, year)}</strong>
            <span className={s.unit}>years old</span>
          </div>
          <p className={s.median}>
            Half of your {measure === "number" ? "listens" : "time listened"}{" "}
            came out in {median} or before
          </p>
        </>
      )}
    </TitleCard>
  );
}
