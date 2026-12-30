// Takes the screenshots of the readme and of the landing page again, on
// invented listens: builds the app, fills a disposable MongoDB, starts the
// server logged in without Spotify, and shoots its pages with Chrome in light
// and dark. Needs Docker and Chrome, found where Playwright looks or at
// CHROME_PATH.
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { extname, join, resolve } from "node:path";
import { MongoClient, ObjectId } from "mongodb";
import { chromium } from "playwright-core";
import { inventCatalog } from "./catalog.mjs";
import { inventListens } from "./listens.mjs";

const root = resolve(import.meta.dirname, "../../..");
const clientBuild = join(root, "apps/client/build");
const serverEntry = join(root, "apps/server/build/index.js");
const output = join(root, ".github/readme");
const landingOutput = join(root, "apps/client/landing/images");
const TIMEZONE = "Europe/Paris";
const PERIOD_QUERY = "gname=This%20year";

const DESKTOP = { viewport: { width: 1600, height: 1000 } };
// An iPhone 15, its screens drawn smaller side by side, with a gap between
const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
const SCREEN_WIDTH = 480;
const SCREEN_GAP = 32;
const SCREEN_RADIUS = 36;
// The landing page shows the app in the language it is written in
const LANDING_LOCALES = { en: "en-GB", fr: "fr-FR" };

const CONTENT_TYPES = {
  ".css": "text/css",
  ".html": "text/html",
  ".ico": "image/x-icon",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

const cleanups = [];

function run(command, args, options = {}) {
  return new Promise((done, fail) => {
    const child = spawn(command, args, { stdio: "inherit", ...options });
    child.on("error", fail);
    child.on("exit", (code) =>
      code === 0
        ? done()
        : fail(new Error(`${command} ${args.join(" ")} ended with ${code}`)),
    );
  });
}

function freePort() {
  return new Promise((done, fail) => {
    const server = createServer();
    server.on("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
  });
}

async function waitFor(what, attempt) {
  for (let i = 0; i < 60; i += 1) {
    if (await attempt().catch(() => false)) {
      return;
    }
    await new Promise((wait) => setTimeout(wait, 500));
  }
  throw new Error(`${what} never answered`);
}

async function startMongo() {
  const port = await freePort();
  const name = `music-metrics-screenshots-${process.pid}`;
  await run(
    "docker",
    ["run", "--detach", "--rm", "--name", name].concat([
      "--publish",
      `127.0.0.1:${port}:27017`,
      "mongo:8",
    ]),
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  cleanups.push(() => run("docker", ["stop", name], { stdio: "ignore" }));
  const endpoint = `mongodb://127.0.0.1:${port}/music-metrics`;
  await waitFor("MongoDB", async () => {
    const client = new MongoClient(endpoint, { serverSelectionTimeoutMS: 500 });
    await client.connect();
    await client.close();
    return true;
  });
  return endpoint;
}

async function fill(endpoint, owner, now) {
  const { documents, pictures, songs, artistIds } = inventCatalog();
  const listens = inventListens({ owner, songs, now, timezone: TIMEZONE });
  const client = new MongoClient(endpoint);
  await client.connect();
  const db = client.db();
  await db
    .collection("users")
    .insertOne({
      _id: owner,
      username: "Alex",
      admin: true,
      spotifyId: "screenshots",
      expiresIn: 0,
      accessToken: null,
      refreshToken: null,
      lastTimestamp: now.getTime(),
      tracks: [],
      settings: {
        historyLine: false,
        preferredStatsPeriod: "month",
        nbElements: 10,
        metricUsed: "number",
        darkMode: "follow",
        blacklistedArtists: [],
        timezone: TIMEZONE,
        dateFormat: "default",
      },
      lastImport: null,
      publicToken: null,
      firstListenedAt: listens[0].played_at,
      bannedArtists: [],
    });
  // Invented, so MusicBrainz is not asked about them: their genres are the
  // ones the catalog gives
  await db
    .collection("artists")
    .insertMany(
      documents.artists.map((artist) => ({
        ...artist,
        musicBrainzGenres: [],
        genresLookedUpAt: now,
      })),
    );
  await db.collection("albums").insertMany(documents.albums);
  await db.collection("tracks").insertMany(documents.tracks);
  await db.collection("infos").insertMany(listens);
  await client.close();
  return { pictures, artistIds };
}

async function startServer(env) {
  const server = spawn(process.execPath, [serverEntry], {
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  server.stdout.on("data", (chunk) => (logs += chunk));
  server.stderr.on("data", (chunk) => (logs += chunk));
  cleanups.push(() => server.kill());
  await waitFor("The server", async () => {
    const response = await fetch(`${env.API_ENDPOINT}/global/preferences`);
    return response.ok;
  }).catch((e) => {
    console.error(logs);
    throw e;
  });
}

// The address of the API the client is built with, which its image replaces
async function readBuiltApi() {
  const variables = await readFile(join(clientBuild, "variables.js"), "utf8");
  const address = variables.match(/API_ENDPOINT = "(.+)"/)?.[1];
  if (!address) {
    throw new Error("The variables.js of the client names no API_ENDPOINT");
  }
  return address;
}

// Serves the built client from its address, as its image serves it, with
// the pictures of the invented catalog
async function serveClient(context, { origin, api, builtApi, pictures }) {
  await context.route(`${origin}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pictures.has(pathname)) {
      await route.fulfill({
        contentType: CONTENT_TYPES[".svg"],
        body: pictures.get(pathname),
      });
      return;
    }
    const file = extname(pathname) ? pathname : "/index.html";
    const body = await readFile(join(clientBuild, file)).catch(() => null);
    if (!body) {
      await route.fulfill({ status: 404 });
      return;
    }
    await route.fulfill({
      contentType: CONTENT_TYPES[extname(file)] ?? "application/octet-stream",
      body: [".html", ".js"].includes(extname(file))
        ? body.toString().replaceAll(builtApi, api)
        : body,
    });
  });
}

async function shoot(browser, options, app, paths) {
  const context = await browser.newContext({
    locale: "en-GB",
    ...options,
    timezoneId: TIMEZONE,
    serviceWorkers: "block",
    // The page is served by Playwright, out of the loopback the server is on
    permissions: ["local-network-access"],
  });
  await serveClient(context, app);
  // The server logs in its user without Spotify
  await context.request.get(`${app.api}/oauth/spotify`);
  const shots = [];
  for (const path of paths) {
    const page = await context.newPage();
    await page.goto(`${app.origin}${path}?${PERIOD_QUERY}`);
    await page.waitForLoadState("networkidle");
    await page.waitForFunction(
      () =>
        document.fonts.status === "loaded" &&
        // A list that loads more at its end keeps a spinner there
        [...document.querySelectorAll(".MuiCircularProgress-root")].every(
          (spinner) => spinner.getBoundingClientRect().top >= innerHeight,
        ),
    );
    // The charts draw themselves in
    await page.waitForTimeout(2000);
    // A call that failed leaves a hole in the page, and a banner that tells it
    if (await page.locator(".MuiSnackbar-root, .MuiSkeleton-root").count()) {
      throw new Error(`${path} did not load whole, take the screenshots again`);
    }
    shots.push(await page.screenshot());
    await page.close();
  }
  await context.close();
  return shots;
}

// Draws the shots side by side, rounded, and encodes them in WebP
async function compose(browser, shots, { width, height, radius }) {
  const page = await browser.newPage();
  const image = await page.evaluate(
    async ({ sources, width: w, height: h, radius: r, gap }) => {
      const canvas = document.createElement("canvas");
      canvas.width = sources.length * w + (sources.length - 1) * gap;
      canvas.height = h;
      const context = canvas.getContext("2d");
      context.imageSmoothingQuality = "high";
      for (const [i, source] of sources.entries()) {
        const shot = new Image();
        shot.src = source;
        await shot.decode();
        context.save();
        context.beginPath();
        context.roundRect(i * (w + gap), 0, w, h, r);
        context.clip();
        context.drawImage(shot, i * (w + gap), 0, w, h);
        context.restore();
      }
      return canvas.toDataURL("image/webp", 0.9);
    },
    {
      sources: shots.map(
        (s) => `data:image/png;base64,${s.toString("base64")}`,
      ),
      width,
      height,
      radius,
      gap: SCREEN_GAP,
    },
  );
  await page.close();
  return Buffer.from(image.split(",")[1], "base64");
}

const phoneFrame = {
  width: SCREEN_WIDTH,
  height: Math.round(
    (PHONE.viewport.height * SCREEN_WIDTH) / PHONE.viewport.width,
  ),
};

// The landing page rounds its screens itself
async function shootLanding(browser, app, artist, language, colorScheme) {
  const options = { colorScheme, locale: LANDING_LOCALES[language] };
  const phones = { home: "/", recap: "/recap", artist, taste: "/taste" };
  const [desktop] = await shoot(browser, { ...DESKTOP, ...options }, app, [
    "/",
  ]);
  const screens = await shoot(
    browser,
    { ...PHONE, ...options },
    app,
    Object.values(phones),
  );
  const write = async (name, shot, frame) =>
    writeFile(
      join(landingOutput, `${name}-${language}-${colorScheme}.webp`),
      await compose(browser, [shot], { ...frame, radius: 0 }),
    );
  await write("desktop", desktop, DESKTOP.viewport);
  for (const [i, name] of Object.keys(phones).entries()) {
    await write(`phone-${name}`, screens[i], phoneFrame);
  }
  console.log(`landing: ${language}, ${colorScheme}`);
}

async function main() {
  await run("pnpm", [
    "--filter",
    "@music-metrics/server",
    "--filter",
    "@music-metrics/client",
    "build",
  ]);
  const now = new Date();
  const owner = new ObjectId();
  const mongo = await startMongo();
  const [apiPort, clientPort] = [await freePort(), await freePort()];
  const api = `http://127.0.0.1:${apiPort}`;
  const origin = `http://127.0.0.1:${clientPort}`;
  const env = {
    ...process.env,
    API_ENDPOINT: api,
    CLIENT_ENDPOINT: origin,
    MONGO_ENDPOINT: mongo,
    PORT: String(apiPort),
    SPOTIFY_PUBLIC: "screenshots",
    SPOTIFY_SECRET: "screenshots",
    TIMEZONE,
    LOG_LEVEL: "error",
  };
  await run(process.execPath, [serverEntry, "--migrate"], {
    env,
    stdio: ["ignore", "ignore", "inherit"],
  });
  const { pictures, artistIds } = await fill(mongo, owner, now);
  await startServer({ ...env, OFFLINE_DEV_ID: owner.toString() });

  const browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" },
  );
  cleanups.push(() => browser.close());
  const app = { origin, api, builtApi: await readBuiltApi(), pictures };
  const artist = `/artist/${artistIds.get("Velvet Cartography")}`;
  for (const colorScheme of ["light", "dark"]) {
    const [home] = await shoot(browser, { ...DESKTOP, colorScheme }, app, [
      "/",
    ]);
    await writeFile(
      join(output, `home-${colorScheme}.webp`),
      await compose(browser, [home], { ...DESKTOP.viewport, radius: 0 }),
    );
    const screens = await shoot(browser, { ...PHONE, colorScheme }, app, [
      "/top/songs",
      "/all",
      artist,
    ]);
    await writeFile(
      join(output, `screens-${colorScheme}.webp`),
      await compose(browser, screens, { ...phoneFrame, radius: SCREEN_RADIUS }),
    );
    console.log(
      `${colorScheme}: home-${colorScheme}.webp, screens-${colorScheme}.webp`,
    );
  }
  await mkdir(landingOutput, { recursive: true });
  for (const language of Object.keys(LANDING_LOCALES)) {
    for (const colorScheme of ["light", "dark"]) {
      await shootLanding(browser, app, artist, language, colorScheme);
    }
  }
}

try {
  await main();
} finally {
  for (const cleanup of cleanups.reverse()) {
    await Promise.resolve()
      .then(cleanup)
      .catch(() => {});
  }
}
