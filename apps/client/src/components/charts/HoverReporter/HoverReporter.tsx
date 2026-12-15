import { useEffect } from "react";
import { useActiveTooltipLabel, useIsTooltipActive } from "recharts";

interface HoverReporterProps {
  onHover: (x: number | undefined) => void;
}

// Tells the parent of a chart which point is active, be it with the mouse, the
// finger or the arrows of the keyboard. It has to be rendered in the chart.
export default function HoverReporter({ onHover }: HoverReporterProps) {
  const isActive = useIsTooltipActive();
  const label = useActiveTooltipLabel();
  const x = isActive && label !== undefined ? Number(label) : undefined;

  useEffect(() => {
    onHover(x);
  }, [onHover, x]);

  return null;
}
