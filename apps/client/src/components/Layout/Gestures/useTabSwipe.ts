import { useLocation } from "react-router-dom";
import { swipeDirection } from "../../../services/gestures";
import { useNavigate } from "../../../services/hooks/useNavigate";
import { neighbourTab } from "../../../services/tabs";
import { ancestors, useGlide } from "./useGlide";

const FIELDS =
  "input, textarea, select, [contenteditable]:not([contenteditable='false'])";

// Whether an element scrolls sideways, as it is wider than its box.
function scrollsSideways(element: Element) {
  const { overflowX } = getComputedStyle(element);
  return (
    (overflowX === "auto" || overflowX === "scroll") &&
    element.scrollWidth > element.clientWidth
  );
}

// Whether a glide sideways from the target belongs to the page: in a field,
// on a chart, whose tooltip follows the finger, or in what scrolls sideways.
function keepsItsGesture(target: EventTarget | null) {
  return ancestors(target).some(
    (element) =>
      element.matches(FIELDS) ||
      element.matches(".recharts-wrapper") ||
      scrollsSideways(element),
  );
}

// The swipe between neighbouring tabs: a clear glide sideways opens the next
// tab or the one before, in the direction of the finger.
export function useTabSwipe(active: boolean) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  useGlide({
    active,
    begin: (_start, target) => !keepsItsGesture(target),
    end: (glide) => {
      const link = neighbourTab(
        pathname,
        swipeDirection(glide, window.innerWidth),
        search,
      );
      if (link) {
        navigate(link);
      }
    },
  });
}
