import clsx from "clsx";
import { barsOf } from "../../services/weeksCurve";
import s from "./index.module.css";

interface WeeksCurveProps {
  // The listens of each week, those of the hook or the deep dive last
  curve: number[];
  // The weeks of the hook or the deep dive
  weeks: number;
}

// The listens of each week of a hook or a deep dive as bars, the weeks before
// it faint. The text beside it says what it shows.
export default function WeeksCurve({ curve, weeks }: WeeksCurveProps) {
  const bars = barsOf(curve, weeks);
  const highest = Math.max(1, ...bars.map(({ listens }) => listens));
  return (
    <span className={s.curve} aria-hidden>
      {bars.map(({ listens, held }, bar) => (
        <i
          key={bar}
          className={clsx(held && s.held)}
          style={{ height: `${(100 * listens) / highest}%` }}
        />
      ))}
    </span>
  );
}
