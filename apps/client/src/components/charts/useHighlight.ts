import { useState } from "react";
import { indexOfMax } from "../../services/curve";

// The point that a chart highlights and whose value is written next to its
// title: the highest one until another is hovered, none when nothing was listened
// to. And the one hovered, if any.
export function useHighlight<D extends { x: number; y: number }>(data: D[]) {
  const [hoveredX, setHoveredX] = useState<number | undefined>();

  const hovered = data.find((item) => item.x === hoveredX);
  const highest = data[indexOfMax(data.map((item) => item.y))];

  return {
    highlighted: hovered ?? (highest?.y ? highest : undefined),
    hovered,
    onHover: setHoveredX,
  };
}
