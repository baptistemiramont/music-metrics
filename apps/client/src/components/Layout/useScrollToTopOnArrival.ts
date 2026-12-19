import { useLayoutEffect, useRef } from "react";
import {
  NavigationType,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import { arrivesAtTop } from "../../services/tabs";

// Brings a page opened from another to its top, before it is painted. It is
// the document that scrolls, and it would keep the scroll of the page before,
// cut to the height of the new one. Only the path counts: new parameters in
// the address leave the page where it is.
export function useScrollToTopOnArrival() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previous = useRef(pathname);

  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = pathname;
    if (arrivesAtTop(from, pathname, navigationType === NavigationType.Pop)) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [navigationType, pathname]);
}
