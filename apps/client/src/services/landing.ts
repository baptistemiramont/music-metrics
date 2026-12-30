// The landing page, which the page served in production holds beside the app
// for a visitor without an account (landing/plugin.ts).

// The class landing/landing.js gives the page as the landing page shows, the
// app hidden under it.
const SHOWS_CLASS = "landing-shows";

export function landingShows() {
  return document.documentElement.classList.contains(SHOWS_CLASS);
}

// Leaves the page to the app, once an account turns out to be logged in
export function leaveLanding() {
  if (landingShows()) {
    document.documentElement.classList.remove(SHOWS_CLASS);
    document.title = "Music Metrics";
  }
  document.getElementById("landing")?.remove();
}
