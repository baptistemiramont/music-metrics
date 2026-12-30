import { isAxiosError } from "axios";
import { useSyncExternalStore } from "react";

import { LocalStorage } from "./storage";
import { getApiEndpoint } from "./tools";

// Also named in public/sw.js, which keeps the responses of the API there.
const KEPT_RESPONSES_CACHE = "api";
// Set by public/sw.js on a response it kept, to when it was received.
const KEPT_AT_HEADER = "x-kept-at";
// The account whose responses are kept. Also named in landing/landing.js.
const KEPT_ACCOUNT_KEY = "kept-account";

export function registerServiceWorker() {
  if (
    process.env.NODE_ENV !== "production" ||
    !("serviceWorker" in navigator)
  ) {
    return;
  }
  navigator.serviceWorker
    .register(`/sw.js?api=${encodeURIComponent(getApiEndpoint())}`, {
      // The service worker and its rules are checked at every opening.
      updateViaCache: "none",
    })
    .catch(console.error);
}

// When the oldest kept response shown was received, while the API cannot be
// reached; null once it answers again.
let keptAt: number | null = null;
const listeners = new Set<() => void>();

// Called on every response of the API, to tell kept ones from fresh ones.
export function noteKeptAt(headers: Record<string, unknown>) {
  const header = headers[KEPT_AT_HEADER];
  const receivedAt = typeof header === "string" ? Date.parse(header) : NaN;
  const next = Number.isNaN(receivedAt)
    ? null
    : Math.min(keptAt ?? receivedAt, receivedAt);
  if (next !== keptAt) {
    keptAt = next;
    listeners.forEach((listener) => listener());
  }
}

// Whether the last response of the API came from the kept ones.
export function answeredFromKept() {
  return keptAt !== null;
}

export function useKeptAt() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => keptAt,
  );
}

// The answers of nginx while the server is down, as during a deployment.
const UNREACHABLE_STATUSES = [502, 503, 504];

// Whether a request failed because the network or the server is out of reach.
export function isUnreachable(error: unknown) {
  return (
    isAxiosError(error) &&
    (!error.response || UNREACHABLE_STATUSES.includes(error.response.status))
  );
}

// Whether the server has nothing where a request asked: it would answer the
// same again.
export function isMissing(error: unknown) {
  return isAxiosError(error) && error.response?.status === 404;
}

// So that nobody reads the stats of an account offline after its logout.
export async function forgetKeptResponses() {
  LocalStorage.delete(KEPT_ACCOUNT_KEY);
  if ("caches" in window) {
    await caches.delete(KEPT_RESPONSES_CACHE);
  }
}

// So that an account logged in after another, without a logout between them,
// never reads the other's stats offline.
export async function keepResponsesOf(accountId: string) {
  if (LocalStorage.get(KEPT_ACCOUNT_KEY) === accountId) {
    return;
  }
  await forgetKeptResponses();
  LocalStorage.set(KEPT_ACCOUNT_KEY, accountId);
}
