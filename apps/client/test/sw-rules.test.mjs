import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { describe, it } from "node:test";

const require = createRequire(import.meta.url);
const {
  isFileAsked,
  isKeptRequest,
  isUpdateCheck,
  keptKey,
  pageOf,
  shellAssets,
  shownNotification,
} = require("../public/sw-rules.js");

const api = "https://music.example/api";

describe("shellAssets", () => {
  // The head of index.html as rsbuild writes it.
  const html = `<head>
  <link rel="icon" href="/favicon.ico" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/manifest.json" crossorigin="use-credentials" />
  <script src="/variables.js"></script>
  <meta property="og:image" content="https://music.example/api/static/your_spotify_1200.png">
<link rel="icon" href="/favicon.ico"><script defer src="/static/js/index.19993dc78d.js"></script><link href="/static/css/index.018b9ac03d.css" rel="stylesheet"></head>`;

  it("lists every file the page loads, once", () => {
    assert.deepEqual(shellAssets(html, "https://music.example").sort(), [
      "https://music.example/apple-touch-icon.png",
      "https://music.example/favicon.ico",
      "https://music.example/manifest.json",
      "https://music.example/static/css/index.018b9ac03d.css",
      "https://music.example/static/js/index.19993dc78d.js",
      "https://music.example/variables.js",
    ]);
  });

  it("leaves out the links and the screens of the landing page", () => {
    const landing = `<link rel="canonical" href="https://music.example/fr">
<link rel="alternate" hreflang="en" href="https://music.example/">
<script src="/landing.js"></script></head>
<a class="login" href="https://music.example/api/oauth/spotify">Log in</a>
<img src="/images/desktop-en-light.webp">`;

    assert.deepEqual(shellAssets(landing, "https://music.example"), [
      "https://music.example/landing.js",
    ]);
  });

  it("leaves out the files of another origin", () => {
    const withFont = `<link href="https://fonts.example/font.css" rel="stylesheet"><script src="/variables.js"></script>`;

    assert.deepEqual(shellAssets(withFont, "https://music.example"), [
      "https://music.example/variables.js",
    ]);
  });
});

describe("isFileAsked", () => {
  const script = "https://music.example/static/js/async/7.30c961e813.js";

  it("takes the script asked for", () => {
    assert.equal(isFileAsked(script, true, "application/javascript"), true);
  });

  it("refuses index.html in place of a script the server no longer has", () => {
    assert.equal(isFileAsked(script, true, "text/html; charset=utf-8"), false);
  });

  it("refuses a failure", () => {
    assert.equal(isFileAsked(script, false, "application/javascript"), false);
  });
});

describe("isUpdateCheck", () => {
  const origin = "https://music.example";

  it("tells the page looking for an update", () => {
    assert.equal(isUpdateCheck("cors", `${origin}/`, origin), true);
  });

  it("leaves the navigations to the kept index.html", () => {
    assert.equal(isUpdateCheck("navigate", `${origin}/`, origin), false);
    assert.equal(
      isUpdateCheck("navigate", `${origin}/top/songs`, origin),
      false,
    );
  });

  it("leaves the other files of the client to their own rules", () => {
    for (const path of [
      "/manifest.json",
      "/variables.js",
      "/static/js/index.19993dc78d.js",
    ]) {
      assert.equal(isUpdateCheck("cors", `${origin}${path}`, origin), false);
    }
  });

  it("leaves alone the root of another origin", () => {
    assert.equal(isUpdateCheck("cors", "https://i.scdn.co/", origin), false);
  });
});

describe("isKeptRequest", () => {
  it("keeps what the client reads from the API", () => {
    assert.equal(isKeptRequest("GET", `${api}/spotify/top/songs`, api), true);
    assert.equal(isKeptRequest("GET", `${api}/me`, api), true);
  });

  it("does not keep what the client sends", () => {
    assert.equal(isKeptRequest("POST", `${api}/settings`, api), false);
  });

  it("leaves the Spotify login alone", () => {
    assert.equal(isKeptRequest("GET", `${api}/oauth/spotify`, api), false);
    assert.equal(
      isKeptRequest("GET", `${api}/oauth/spotify/callback?code=1`, api),
      false,
    );
  });

  it("does not keep what lies outside the API", () => {
    assert.equal(
      isKeptRequest("GET", "https://music.example/static/js/index.js", api),
      false,
    );
    assert.equal(
      isKeptRequest("GET", "https://music.example/apiary", api),
      false,
    );
    assert.equal(
      isKeptRequest("GET", "https://i.scdn.co/image/ab67616d", api),
      false,
    );
  });

  it("accepts an API endpoint written with a trailing slash", () => {
    assert.equal(isKeptRequest("GET", `${api}/me`, `${api}/`), true);
  });
});

describe("keptKey", () => {
  it("finds a stat again when only the end of its period moved", () => {
    const monday = `${api}/spotify/top/songs?start=2026-12-01T00%3A00%3A00.000Z&end=2026-12-14T09%3A00%3A00.000Z&nb=10`;
    const tuesday = `${api}/spotify/top/songs?start=2026-12-01T00%3A00%3A00.000Z&end=2026-12-15T21%3A30%3A00.000Z&nb=10`;

    assert.equal(
      keptKey(monday, Date.parse("2026-12-14T09:00:01.000Z")),
      keptKey(tuesday, Date.parse("2026-12-15T21:30:01.000Z")),
    );
  });

  it("keeps two periods with different starts apart", () => {
    const december = `${api}/spotify/top/songs?start=2026-12-01T00%3A00%3A00.000Z&end=2027-01-01T08%3A00%3A00.000Z`;
    const january = `${api}/spotify/top/songs?start=2027-01-01T00%3A00%3A00.000Z&end=2027-01-01T08%3A00%3A00.000Z`;

    assert.notEqual(keptKey(december), keptKey(january));
  });

  it("keeps a custom period apart from another with the same start", () => {
    const now = Date.parse("2026-12-14T09:00:00.000Z");
    const tenDays = `${api}/spotify/top/songs?start=2026-12-01T00%3A00%3A00.000Z&end=2026-12-10T23%3A59%3A59.000Z`;
    const wholeMonth = `${api}/spotify/top/songs?start=2026-12-01T00%3A00%3A00.000Z&end=2026-12-31T23%3A59%3A59.000Z`;

    assert.notEqual(keptKey(tenDays, now), keptKey(wholeMonth, now));
  });

  it("keeps requests apart on any other parameter", () => {
    const byDay = `${api}/spotify/songs_per?start=2026-12-01T00%3A00%3A00.000Z&end=2026-12-14T09%3A00%3A00.000Z&timeSplit=day`;
    const byHour = `${api}/spotify/songs_per?start=2026-12-01T00%3A00%3A00.000Z&end=2026-12-14T09%3A00%3A00.000Z&timeSplit=hour`;

    assert.notEqual(keptKey(byDay), keptKey(byHour));
  });

  it("does not depend on the order of the parameters", () => {
    assert.equal(
      keptKey(`${api}/spotify/gethistory?number=20&offset=0`),
      keptKey(`${api}/spotify/gethistory?offset=0&number=20`),
    );
  });

  it("keeps requests to different routes apart", () => {
    assert.notEqual(keptKey(`${api}/artist/1`), keptKey(`${api}/album/1`));
  });
});

describe("shownNotification", () => {
  it("shows what the server sent, and keeps the page it opens", () => {
    const sent = { title: "Your week", body: "4 listens", url: "/recap" };

    assert.deepEqual(shownNotification(JSON.stringify(sent)), {
      title: "Your week",
      options: {
        body: "4 listens",
        icon: "/icon-192.png",
        data: { url: "/recap" },
      },
    });
  });

  it("still shows one for a push it cannot read", () => {
    assert.equal(shownNotification(undefined).title, "Music Metrics");
    assert.equal(shownNotification("not JSON").title, "Music Metrics");
  });
});

describe("pageOf", () => {
  const origin = "https://music.example";

  it("is a page of the app, its home unless told", () => {
    assert.equal(pageOf("/recap", origin), "https://music.example/recap");
    assert.equal(pageOf(undefined, origin), "https://music.example/");
  });

  it("is never a page of another site", () => {
    assert.equal(pageOf("https://other.example/", origin), `${origin}/`);
    assert.equal(pageOf("//other.example/", origin), `${origin}/`);
  });
});
