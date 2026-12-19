import clsx from "clsx";
import { useMobile } from "../../services/hooks/hooks";
import Text from "../Text";
import { formatPercent } from "../../services/numbers";
import s from "./index.module.css";

interface ValueWithShareProps {
  value: string;
  /** Between 0 and 1, the part of the total of the period */
  share: number;
  /** Between 0 and 1, the bar against the number one of a top */
  bar?: number;
}

function Bar({ length, className }: { length: number; className?: string }) {
  return (
    <span className={clsx(s.track, className)} aria-hidden>
      <span className={s.bar} style={{ width: `${length * 100}%` }} />
    </span>
  );
}

export default function ValueWithShare({
  value,
  share,
  bar,
}: ValueWithShareProps) {
  const [isMobile] = useMobile();

  if (isMobile) {
    return (
      <div>
        <Text element="div" size="normal" className={clsx("number", "right")}>
          {value}
        </Text>
        {bar !== undefined && <Bar length={bar} className={s.under} />}
      </div>
    );
  }

  return (
    <div className={s.root}>
      {bar !== undefined && <Bar length={bar} />}
      <div>
        <Text element="div" size="normal" className="number">
          {value}
        </Text>
        <Text element="div" size="small" greyed>
          {formatPercent(Math.floor(share * 10000) / 100)}
        </Text>
      </div>
    </div>
  );
}
