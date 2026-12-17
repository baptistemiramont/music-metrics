import { useEffect, useEffectEvent } from "react";
import { Glide, Point } from "../../../services/gestures";

interface GlideOptions {
  // False to listen to nothing
  active: boolean;
  // Whether the glide starting there, on target, is to be followed
  begin: (start: Point, target: EventTarget | null) => boolean;
  // On each move of a followed finger
  follow?: (glide: Glide) => void;
  // When the finger lifts
  end: (glide: Glide) => void;
  // When the gesture is cut short: a second finger, a call, the system
  // taking it over
  cancel?: () => void;
}

// The elements from the target up to the document, the closest first.
export function ancestors(target: EventTarget | null) {
  const elements: Element[] = [];
  for (
    let element = target instanceof Element ? target : null;
    element;
    element = element.parentElement
  ) {
    elements.push(element);
  }
  return elements;
}

// The sheet of the menu, the dialogs and the popups, above the page: a glide
// there is theirs.
function onOverlay(target: EventTarget | null) {
  return target instanceof Element && target.closest(".MuiModal-root") !== null;
}

// Follows a glide of one finger on the page, with passive listeners: the
// scroll is never held back, the gesture only comes on top of it.
export function useGlide(options: GlideOptions) {
  const { active } = options;
  const begin = useEffectEvent(options.begin);
  const follow = useEffectEvent((glide: Glide) => options.follow?.(glide));
  const end = useEffectEvent(options.end);
  const cancel = useEffectEvent(() => options.cancel?.());

  useEffect(() => {
    if (!active) {
      return undefined;
    }

    let start: Point | null = null;

    const glideTo = (touch: Touch, from: Point): Glide => ({
      start: from,
      dx: touch.clientX - from.x,
      dy: touch.clientY - from.y,
    });

    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      // A second finger cuts the glide: it is a pinch
      if (event.touches.length !== 1 || !touch) {
        if (start) {
          cancel();
        }
        start = null;
        return;
      }
      const point = { x: touch.clientX, y: touch.clientY };
      // Zoomed in, the finger moves the view
      const zoomed = (window.visualViewport?.scale ?? 1) > 1;
      start =
        !zoomed && !onOverlay(event.target) && begin(point, event.target)
          ? point
          : null;
    };

    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (start && touch) {
        follow(glideTo(touch, start));
      }
    };

    const onEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (start && touch) {
        end(glideTo(touch, start));
      }
      start = null;
    };

    const onCancel = () => {
      if (start) {
        cancel();
      }
      start = null;
    };

    const passive = { passive: true };
    document.addEventListener("touchstart", onStart, passive);
    document.addEventListener("touchmove", onMove, passive);
    document.addEventListener("touchend", onEnd, passive);
    document.addEventListener("touchcancel", onCancel, passive);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onCancel);
    };
  }, [active]);
}
