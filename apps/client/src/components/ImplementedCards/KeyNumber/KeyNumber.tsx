import { ArrowDownward, ArrowUpward, DragHandle } from "@mui/icons-material";
import { Skeleton } from "@mui/material";
import clsx from "clsx";
import { formatNumber } from "../../../services/numbers";
import { changeFrom } from "../../../services/previousPeriod";
import TitleCard from "../../TitleCard";
import { texts } from "../texts";
import { ImplementedCardProps } from "../types";
import s from "./index.module.css";

interface KeyNumberProps extends ImplementedCardProps {
  title: string;
  /** Null while it loads */
  value: number | null;
  /** What the value is compared with, when there is something: the total of
   * the Previous period, or of the Recap year before. A total of 0 is
   * compared with nothing. */
  previous?: {
    /** Null while it loads */
    value: number | null;
    /** The unit of the period compared: "day", "week", "month", "year",
     * "period", or "recap" */
    unit: string;
  };
  format?: (value: number) => string;
  /** What comes after the number */
  legend?: string;
  /** The number of the page that counts the most */
  vivid?: boolean;
}

interface ComparisonProps {
  value: number;
  oldValue: number;
  unit: string;
}

function Comparison({ value, oldValue, unit }: ComparisonProps) {
  const percentMore = changeFrom(oldValue, value);
  const t = texts().keyNumber;

  if (percentMore === null) {
    return null;
  }
  if (percentMore === 0) {
    return (
      <div className={s.comparison}>
        <DragHandle className={s.more} />
        {value === oldValue ? t.same(unit) : t.aboutSame(unit)}
      </div>
    );
  }
  return (
    <div className={s.comparison}>
      {percentMore > 0 ? (
        <ArrowUpward className={s.more} />
      ) : (
        <ArrowDownward className={s.less} />
      )}
      {percentMore > 0
        ? t.more(percentMore, unit)
        : t.less(Math.abs(percentMore), unit)}
    </div>
  );
}

export default function KeyNumber({
  className,
  title,
  value,
  previous,
  format = formatNumber,
  legend,
  vivid,
}: KeyNumberProps) {
  const cardClassName = clsx(s.root, className, vivid && s.vivid);

  if (value === null || previous?.value === null) {
    return (
      <TitleCard title={title} className={cardClassName}>
        <div className={s.number}>
          <Skeleton width={120} />
        </div>
        <div className={s.comparison}>
          <Skeleton width={160} />
        </div>
      </TitleCard>
    );
  }

  return (
    <TitleCard title={title} className={cardClassName} fade>
      <div className={s.value}>
        <strong className={s.number}>{format(value)}</strong>
        {legend && <span className={s.legend}>{legend}</span>}
      </div>
      {previous && (
        <Comparison
          value={value}
          oldValue={previous.value}
          unit={previous.unit}
        />
      )}
    </TitleCard>
  );
}
