import { useEffect } from "react";
import { prefersReducedMotion } from "./gestures";
import { paintThemeColor } from "./theme";

// The class public/intro.js gives the page as the intro plays.
const PLAYS_CLASS = "intro-plays";
// How long the intro takes to fade away.
const LEAVE_MS = 250;
// The longest the intro covers the launch, from the start of the page: past
// it, a slow network or server, the app shows its own spinner.
const LONGEST_MS = 3000;

let leaving = false;

// Whether the intro of the launch on a phone covers the page.
export function introPlays() {
  return document.documentElement.classList.contains(PLAYS_CLASS);
}

// Takes the intro away once its logo is drawn and held. Without the intro,
// it only removes what index.html wrote of it.
function endIntro() {
  const intro = document.getElementById("intro");
  if (!intro || leaving) {
    return;
  }
  leaving = true;
  const remove = () => {
    intro.remove();
    document.documentElement.classList.remove(PLAYS_CLASS);
    paintThemeColor();
  };
  if (!introPlays()) {
    remove();
    return;
  }
  const shown = intro.getAnimations?.({ subtree: true }) ?? [];
  Promise.all(shown.map((animation) => animation.finished))
    .then(() => {
      // The page under it answers the finger as soon as it fades
      intro.style.pointerEvents = "none";
      return intro.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: prefersReducedMotion() ? 0 : LEAVE_MS,
        easing: "ease-out",
        fill: "forwards",
      }).finished;
    })
    .catch(() => undefined)
    .finally(remove);
}

// The intro of the launch on a phone, drawn by index.html as the app loads
// and started by public/intro.js, leaves once the page is ready to show
// (useIntroEnd), or once the launch has lasted too long.
export function useLongestIntro() {
  useEffect(() => {
    const longest = setTimeout(
      endIntro,
      Math.max(0, LONGEST_MS - performance.now()),
    );
    return () => clearTimeout(longest);
  }, []);
}

export function useIntroEnd(pageReady: boolean) {
  useEffect(() => {
    if (pageReady) {
      endIntro();
    }
  }, [pageReady]);
}
