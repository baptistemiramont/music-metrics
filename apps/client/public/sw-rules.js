// The rules of the service worker (sw.js), kept apart so that the tests can
// load them in Node.

// The base of the API, with its trailing slash, so that /apiary is not in /api.
function apiBase(apiEndpoint) {
  return apiEndpoint.endsWith("/") ? apiEndpoint : `${apiEndpoint}/`;
}

// Whether a response of the API is kept for offline use: what the client
// reads, but never the Spotify login, which goes through /oauth in full page
// navigations.
function isKeptRequest(method, url, apiEndpoint) {
  const base = apiBase(apiEndpoint);
  return (
    method === "GET" && url.startsWith(base) && !url.startsWith(`${base}oauth/`)
  );
}

// Whether a request is the page left open asking for "/" to tell whether an
// update is out (src/services/update.ts). It reaches the network alone: the
// update is kept once a page of it opens, which forgets the responses the
// older version kept.
function isUpdateCheck(mode, url, origin) {
  const requested = new URL(url);
  return (
    mode !== "navigate" &&
    requested.origin === origin &&
    requested.pathname === "/"
  );
}

// How close to the moment of the request the end of a period must be to mean
// "now".
const NOW_MARGIN_MS = 24 * 60 * 60 * 1000;

// The key under which an API response is kept. The periods the client offers
// end at the moment the page was loaded, so such an end is left out: the stat of
// this month seen yesterday answers the same stat today, offline. Any other end,
// as a custom period has, and any other start keep the periods apart.
function keptKey(url, now = Date.now()) {
  const kept = new URL(url);
  const end = Date.parse(kept.searchParams.get("end") ?? "");
  if (Math.abs(now - end) < NOW_MARGIN_MS) {
    kept.searchParams.delete("end");
  }
  kept.searchParams.sort();
  return kept.href;
}

// The files index.html loads from its own origin: the scripts, the styles,
// variables.js, the manifest, the icons and the font. The service worker keeps
// them, and forgets those of an older version. The links and the screens of the
// landing page are not files of the app.
function shellAssets(html, origin) {
  const assets = new Set();
  for (const [tag, path] of html.matchAll(
    /<(?:script|link)\s(?:[^>]*\s)?(?:src|href)="([^"]+)"[^>]*>/g,
  )) {
    if (/\srel="(?:canonical|alternate)"/.test(tag)) {
      continue;
    }
    const asset = new URL(path, origin);
    if (asset.origin === origin) {
      assets.add(asset.href);
    }
  }
  return [...assets];
}

// Whether an answer is the file asked for. The server answers index.html for a
// script or a style it no longer has, as after a deployment: kept under their
// name, it would break the page that loads them.
function isFileAsked(url, ok, contentType) {
  const isStatic = new URL(url).pathname.startsWith("/static/");
  return ok && !(isStatic && contentType?.startsWith("text/html"));
}

// What to show of a push, as the server writes it (tools/notifications there).
function shownNotification(text) {
  let sent = {};
  try {
    sent = JSON.parse(text) ?? {};
  } catch {
    // Shown by the name of the app alone
  }
  return {
    title: sent.title ?? "Music Metrics",
    options: {
      body: sent.body,
      icon: "/icon-192.png",
      data: { url: sent.url },
    },
  };
}

// The page a notification opens: one of the app, its home unless told.
function pageOf(url, origin) {
  const page = new URL(url ?? "/", origin);
  return page.origin === origin ? page.href : `${origin}/`;
}

if (typeof module === "object") {
  module.exports = {
    apiBase,
    isFileAsked,
    isKeptRequest,
    isUpdateCheck,
    keptKey,
    pageOf,
    shellAssets,
    shownNotification,
  };
}
