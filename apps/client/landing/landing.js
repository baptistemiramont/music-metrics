// Whether the landing page shows, decided before the first paint: index.html
// is the page of every address of the app, and an account the device knows
// opens on its own home. Run before intro.js, whose intro leaves the landing
// page alone. Kept apart from the app, so that the tests can load it in Node.

// The addresses of the landing page, one for each language.
const LANDING_PATHS = ["/", "/fr"];
// How long the app waits once the landing page has loaded.
const APP_DELAY_MS = 2000;

// An account logged in on the device (src/services/offline.ts), or that asked
// to be remembered (src/services/storage.ts), or shown by a public link (src/services/keptToken.ts), or
// that has just logged in (apps/server/src/routes/oauth.ts).
function isExpected({ localStorage, sessionStorage, location }) {
  const query = new URLSearchParams(location.search);
  return (
    localStorage.getItem("kept-account") !== null ||
    localStorage.getItem("remember-me") !== null ||
    sessionStorage.getItem("publicToken") !== null ||
    query.has("token") ||
    query.has("logged-in")
  );
}

function showsLanding(window) {
  const path = window.location.pathname.replace(/(.)\/$/, "$1");
  return LANDING_PATHS.includes(path) && !isExpected(window);
}

// Whether the page in English tells of the one in French: to a browser that
// asks for French before English.
function offersFrench({ location, navigator }) {
  const language = navigator.languages
    .map((locale) => locale.split("-")[0].toLowerCase())
    .find((code) => code === "fr" || code === "en");
  return location.pathname === "/" && language === "fr";
}

// The files of the app, which page.ts holds back.
function loadApp(document) {
  for (const link of document.querySelectorAll('link[rel="app-script"]')) {
    const script = document.createElement("script");
    // As the page writes it: update.ts compares it with the page served
    script.src = link.getAttribute("href");
    // In the order of the page
    script.async = false;
    document.head.append(script);
  }
  for (const link of document.querySelectorAll('link[rel="app-prefetch"]')) {
    link.rel = "prefetch";
  }
}

if (typeof module === "object") {
  module.exports = { loadApp, offersFrench, showsLanding };
} else if (showsLanding(window)) {
  // Well after the page is whole, for the app not to slow its screens down on a
  // phone
  window.addEventListener("load", () =>
    setTimeout(() => loadApp(document), APP_DELAY_MS),
  );
  // Also named in src/services/landing.ts and public/intro.js
  document.documentElement.classList.add("landing-shows");
  if (offersFrench(window)) {
    document.documentElement.classList.add("landing-offers-french");
  }
} else {
  document.addEventListener("DOMContentLoaded", () => loadApp(document));
  document.documentElement.classList.add("landing-skipped");
  document.title = "Music Metrics";
}
