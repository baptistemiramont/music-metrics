// An update of the client, seen by a page left open: an installed app stays
// open for days on a phone, and only a reload runs the update.
import { useSyncExternalStore } from "react";

// Besides every return of the app to the foreground.
const CHECK_INTERVAL_MS = 60 * 60 * 1000;

// A file of the script or the styles of the client, which rsbuild names after
// its content.
const BUNDLE_FILE = /\s(?:src|href)="([^"]*\/static\/(?:js|css)\/[^"]+)"/g;

function bundleOf(html: string) {
  const paths = new Set(
    [...html.matchAll(BUNDLE_FILE)].map(([, path]) => path),
  );
  return [...paths].sort().join(" ");
}

// The update the server serves, named by its files, or null when it serves
// the client that runs. A page without the files of the client, as a captive
// portal sends, is no update.
export function findUpdate(loadedHead: string, servedPage: string) {
  const served = bundleOf(servedPage);
  return served !== "" && served !== bundleOf(loadedHead) ? served : null;
}

let update: string | null = null;
// Dismissed, an update is not offered again: the next one is.
let dismissed: string | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function setUpdate(next: string | null) {
  if (next !== update) {
    update = next;
    notify();
  }
}

// The service worker lets this request reach the network alone (isUpdateCheck
// in public/sw-rules.js): it keeps nothing of the update before a reload.
async function checkForUpdate() {
  try {
    const response = await fetch("/", { cache: "no-cache" });
    if (response.ok) {
      setUpdate(findUpdate(document.head.outerHTML, await response.text()));
    }
  } catch {
    // Offline: the next check will tell.
  }
}

export function watchForUpdates() {
  if (process.env.NODE_ENV !== "production") {
    return;
  }
  setInterval(checkForUpdate, CHECK_INTERVAL_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      checkForUpdate();
    }
  });
}

// The update to offer, if any.
export function useUpdate() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => (update !== dismissed ? update : null),
  );
}

export function dismissUpdate() {
  dismissed = update;
  notify();
}
