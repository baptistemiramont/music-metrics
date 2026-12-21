import { ArrowDownward, ArrowUpward, DragHandle } from "@mui/icons-material";
import { Skeleton, Tooltip } from "@mui/material";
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
  let icon = <DragHandle className={s.more} />;
  let short = t.short.aboutSame(unit);
  let sentence = t.aboutSame(unit);
  if (percentMore === 0 && value === oldValue) {
    short = t.short.same(unit);
    sentence = t.same(unit);
  } else if (percentMore > 0) {
    icon = <ArrowUpward className={s.more} />;
    short = t.short.more(percentMore, unit);
    sentence = t.more(percentMore, unit);
  } else if (percentMore < 0) {
    icon = <ArrowDownward className={s.less} />;
    short = t.short.less(-percentMore, unit);
    sentence = t.less(-percentMore, unit);
  }
  // A tap shows the sentence on a phone, where nothing hovers
  return (
    <Tooltip title={sentence} enterTouchDelay={0}>
      <div className={s.comparison}>
        {icon}
        {short}
      </div>
    </Tooltip>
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
