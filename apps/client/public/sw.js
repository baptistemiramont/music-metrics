// The service worker of Music Metrics, registered in production by
// src/services/offline.ts: the app opens offline, and what it read from the API
// online is read again offline, as long as the period of a stat has not changed.
importScripts("/sw-rules.js");

const SHELL_CACHE = "shell";
// Also named in src/services/offline.ts, which forgets the kept responses at
// logout.
const API_CACHE = "api";
// The kept responses beyond which the oldest are forgotten.
const MAX_KEPT_RESPONSES = 300;
// Tells the client that a response was kept, and when it was received.
const KEPT_AT_HEADER = "X-Kept-At";
// The answers of nginx while the server is down, as during a deployment.
const UNREACHABLE_STATUSES = [502, 503, 504];

const apiEndpoint = new URL(
  new URL(location.href).searchParams.get("api") ?? "/api",
  location.origin,
).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    keepShell()
      .catch(console.error)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }
  if (isKeptRequest(request.method, request.url, apiEndpoint)) {
    event.respondWith(fromApi(event));
    return;
  }
  const url = new URL(request.url);
  // The Spotify covers stay with the browser's cache, which keeps them for
  // months, and the login with the network.
  if (
    url.origin !== location.origin ||
    request.url.startsWith(apiBase(apiEndpoint))
  ) {
    return;
  }
  if (isUpdateCheck(request.mode, request.url, location.origin)) {
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(fromShell(event));
  } else if (url.pathname.startsWith("/static/")) {
    // Their names change with their content.
    event.respondWith(fromCacheFirst(request));
  } else {
    event.respondWith(fromNetworkFirst(request));
  }
});

// Every push shows a notification: Safari turns off those of an app that
// receives one without showing it.
self.addEventListener("push", (event) => {
  const { title, options } = shownNotification(event.data?.text());
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    openPage(pageOf(event.notification.data?.url, location.origin)),
  );
});

// In the app already open, if any, else in a new window
async function openPage(url) {
  const [client] = await self.clients.matchAll({ type: "window" });
  if (client) {
    try {
      await client.focus();
      await client.navigate(url);
      return;
    } catch (error) {
      // A page this service worker does not control yet cannot be navigated
      console.error(error);
    }
  }
  await self.clients.openWindow(url);
}

// Keeps index.html once the files it loads are kept, and forgets those of an
// older version.
async function keepShell(page) {
  const response = page ?? (await fetch("/", { cache: "no-cache" }));
  if (!response.ok) {
    return;
  }
  const html = await response.clone().text();
  const assets = shellAssets(html, location.origin);
  const cache = await caches.open(SHELL_CACHE);

  const kept = (await cache.keys()).map((request) => request.url);
  const missing = assets.filter((url) => !kept.includes(url));
  // A file missing leaves the previous version whole, offline.
  await Promise.all(missing.map((url) => keepFile(cache, url)));
  await cache.put("/", response);

  const older = kept.filter(
    (url) =>
      new URL(url).pathname.startsWith("/static/") && !assets.includes(url),
  );
  if (older.length > 0) {
    await Promise.all(older.map((url) => cache.delete(url)));
    // A new version may read the API differently: it starts from fresh
    // responses.
    await caches.delete(API_CACHE);
  }
}

async function keepFile(cache, url) {
  const response = await fetch(url);
  if (!isFile(response, url)) {
    throw new Error(`${url} is not served`);
  }
  await cache.put(url, response);
}

function isFile(response, url) {
  return isFileAsked(url, response.ok, response.headers.get("content-type"));
}

// Every route of the client is index.html: the page comes from the network
// first, so that a new version shows at the next opening, and from the kept
// one offline.
async function fromShell(event) {
  try {
    const response = await fetch(event.request);
    const isPage = response.headers
      .get("content-type")
      ?.startsWith("text/html");
    if (response.ok && isPage && !response.redirected) {
      event.waitUntil(keepShell(response.clone()).catch(console.error));
    }
    return response;
  } catch (error) {
    const shell = await caches.match("/", { cacheName: SHELL_CACHE });
    if (shell) {
      return shell;
    }
    throw error;
  }
}

async function fromCacheFirst(request) {
  const cached = await caches.match(request, { cacheName: SHELL_CACHE });
  if (cached) {
    return cached;
  }
  const response = await fetch(request);
  if (isFile(response, request.url)) {
    const cache = await caches.open(SHELL_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

// variables.js, the manifest, the icons and the images of the client.
async function fromNetworkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(SHELL_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request, { cacheName: SHELL_CACHE });
    if (cached) {
      return cached;
    }
    throw error;
  }
}

// The API answers from the network, and its kept response stands in when the
// network or the server fails.
async function fromApi(event) {
  const key = keptKey(event.request.url);
  try {
    const response = await fetch(event.request);
    if (response.status === 200) {
      event.waitUntil(keepResponse(key, response.clone()));
    } else if (UNREACHABLE_STATUSES.includes(response.status)) {
      return (await caches.match(key, { cacheName: API_CACHE })) ?? response;
    }
    return response;
  } catch (error) {
    const kept = await caches.match(key, { cacheName: API_CACHE });
    if (kept) {
      return kept;
    }
    throw error;
  }
}

async function keepResponse(key, response) {
  const headers = new Headers(response.headers);
  headers.set(KEPT_AT_HEADER, new Date().toISOString());
  const kept = new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
  const cache = await caches.open(API_CACHE);
  // A response put again moves to the end: the oldest come first.
  await cache.put(key, kept);
  const keys = await cache.keys();
  const forgotten = keys.slice(
    0,
    Math.max(0, keys.length - MAX_KEPT_RESPONSES),
  );
  await Promise.all(forgotten.map((request) => cache.delete(request)));
}
