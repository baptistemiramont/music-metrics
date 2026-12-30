// The intro of the launch on a phone, where the sider and its logo give way to
// the tab bar: the logo index.html draws over the app as it loads, taken away
// by src/services/intro.ts. Run before the first paint, so that a launch
// without the intro never shows it, even for a moment. Kept apart from the
// app, so that the tests can load it in Node.

// Kept as long as the tab, a reload included.
const PLAYED_KEY = "intro-played";
// The dark ground of the intro, the bars of the phone and of the browser
// included, until src/services/intro.ts paints them on the ground of the
// theme.
const INTRO_GROUND = "#1a1a1a";

// Whether the intro plays as the page opens: on a phone, the screens the tab
// bar is for (useSider.ts), and once a session, a reload going straight to
// the page.
function startsIntro(window) {
  if (
    // The landing page (landing/landing.js)
    window.document.documentElement.classList.contains("landing-shows") ||
    !window.matchMedia("(max-width: 900px)").matches ||
    window.sessionStorage.getItem(PLAYED_KEY)
  ) {
    return false;
  }
  window.sessionStorage.setItem(PLAYED_KEY, "true");
  return true;
}

if (typeof module === "object") {
  module.exports = { startsIntro };
} else if (startsIntro(window)) {
  document.documentElement.classList.add("intro-plays");
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute("content", INTRO_GROUND));
}
