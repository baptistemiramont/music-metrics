import clsx from "clsx";
import { useMobile } from "../../services/hooks/hooks";
import Text from "../Text";
import { formatPercent } from "../../services/numbers";

interface ValueWithShareProps {
  value: string;
  /** Between 0 and 1, the part of the total of the period */
  share: number;
}

export default function ValueWithShare({ value, share }: ValueWithShareProps) {
  const [isMobile] = useMobile();

  if (isMobile) {
    return (
      <Text element="div" size="normal" className={clsx("number", "right")}>
        {value}
      </Text>
    );
  }

  return (
    <div>
      <Text element="div" size="normal" className="number">
        {value}
      </Text>
      <Text element="div" size="small" greyed>
        {formatPercent(Math.floor(share * 10000) / 100)}
      </Text>
    </div>
  );
}
