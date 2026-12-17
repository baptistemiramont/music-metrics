import { CSSProperties, ReactNode, useLayoutEffect, useRef } from "react";
import s from "./index.module.css";

interface ScrollProps {
  // Bars in the chart, each given at least barWidth pixels
  count: number;
  barWidth: number;
  children: ReactNode;
}

// On phones a long history scrolls sideways, starting at its newest bars
export default function Scroll({ count, barWidth, children }: ScrollProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = ref.current;
    if (box) {
      box.scrollLeft = box.scrollWidth;
    }
  }, [count]);

  return (
    <div className={s.scroll} ref={ref}>
      <div
        className={s.inner}
        style={{ "--min-width": `${count * barWidth}px` } as CSSProperties}>
        {children}
      </div>
    </div>
  );
}
