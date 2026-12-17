import { RefObject, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { prefersReducedMotion } from "../../../services/gestures";
import { arrivalDirection, Visit } from "../../../services/tabs";
import { historyIndex } from "./history";

// How far the page that arrives slides, in pixels, and how long it takes:
// little and fast, so that the motion goes with the reading without delaying
// it.
const SLIDE = 24;
const DURATION = 200;
const EASE_OUT = "cubic-bezier(0.2, 0, 0, 1)";

// The page that arrives fades in, sliding a little from the side it comes
// from: the next tab or a page opened from the right, the tab before or the
// page gone back to from the left.
export function usePageArrival(
  page: RefObject<HTMLElement | null>,
  active: boolean,
) {
  const { pathname } = useLocation();
  const previous = useRef<Visit | null>(null);
  const running = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const before = previous.current;
    const next = { pathname, historyIndex: historyIndex() };
    previous.current = next;
    // The first page shown is no arrival
    if (!active || !before || !page.current || prefersReducedMotion()) {
      return;
    }
    const direction = arrivalDirection(before, next);
    if (direction === null) {
      return;
    }
    // While it slides, the page is wider than the screen: nothing scrolls
    // sideways meanwhile
    const root = document.documentElement;
    root.style.overflowX = "clip";
    running.current?.cancel();
    const animation = page.current.animate(
      [
        { opacity: 0, transform: `translateX(${direction * SLIDE}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: DURATION, easing: EASE_OUT },
    );
    running.current = animation;
    const done = () => {
      if (running.current === animation) {
        running.current = null;
        root.style.removeProperty("overflow-x");
      }
    };
    animation.addEventListener("finish", done);
    animation.addEventListener("cancel", done);
  }, [active, page, pathname]);
}
