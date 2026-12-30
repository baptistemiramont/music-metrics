// The page of a visitor without an account, in one language: index.html as
// built, with the landing page beside the app and its own head. Nothing here
// waits for the app: the page reads the same without its scripts.

import type { Language } from "@music-metrics/contract";

import { GETTING_STARTED, REPOSITORY } from "../src/services/repository.ts";
import { landingTexts, type LandingTexts, type LinkTo } from "./texts.ts";

// Replaced by variables.sh as the image starts
export const LANDING_URL = "__LANDING_URL__";
const LOGIN_URL = "__API_ENDPOINT__/oauth/spotify";

const AUTHOR = "https://baptistemiramont.fr";
const TARGETS: Record<Parameters<LinkTo>[0], string> = {
  gettingStarted: GETTING_STARTED,
  author: AUTHOR,
  yourSpotify: "https://github.com/Yooooomi/your_spotify",
};
const link: LinkTo = (target, text) =>
  `<a href="${TARGETS[target]}">${text}</a>`;

export const LANDING_PATHS: Record<Language, string> = { en: "/", fr: "/fr" };
const LOCALES: Record<Language, string> = { en: "en_US", fr: "fr_FR" };
const OTHER: Record<Language, Language> = { en: "fr", fr: "en" };

const attribute = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");

// A tag the template no longer has fails the build, rather than leave the page
// without its title or its description
function replaceOnce(html: string, from: string | RegExp, to: string) {
  const parts = html.split(from);
  if (parts.length !== 2) {
    throw new Error(`index.html holds ${from} ${parts.length - 1} times`);
  }
  return parts.join(to);
}

const setMeta = (html: string, name: string, content: string) =>
  replaceOnce(
    html,
    new RegExp(`<meta (?:name|property)="${name}" content="[^"]*">`),
    `<meta ${/^(og|twitter):/.test(name) ? "property" : "name"}="${name}" content="${attribute(content)}">`,
  );

// The screen of a theme and a size, chosen by the browser before it loads any
const sources = (image: Image, language: Language, media = "") =>
  `<source media="${media}(prefers-color-scheme: dark)" srcset="/images/${image}-${language}-dark.webp"${size(image)}>`;

type Image = "desktop" | `phone-${string}`;

const size = (image: Image) =>
  image === "desktop"
    ? ' width="1600" height="1000"'
    : ' width="480" height="1039"';

function phone(image: string, language: Language, alt: string) {
  return `<picture class="phone">${sources(`phone-${image}`, language)}<img src="/images/phone-${image}-${language}-light.webp"${size("phone-home")} alt="${attribute(alt)}" loading="lazy" decoding="async"></picture>`;
}

// The first screen of the page: the home, as a phone or a computer shows it
function home(language: Language, t: LandingTexts) {
  const narrow = "(max-width: 700px)";
  return `<picture class="screen">${sources("phone-home", language, `${narrow} and `)}<source media="${narrow}" srcset="/images/phone-home-${language}-light.webp"${size("phone-home")}>${sources("desktop", language)}<img src="/images/desktop-${language}-light.webp"${size("desktop")} alt="${attribute(t.homeAlt)}" fetchpriority="high"></picture>`;
}

// The drawing of logo.svg, on the dark ground its white points need
const brand = (logo: string) =>
  `<svg viewBox="0 0 100 100" width="30" height="30" aria-hidden="true"><rect width="100" height="100" rx="22" fill="#1a1a1a"/><g transform="translate(14 14) scale(.72)">${logo.replaceAll(/<\/?svg[^>]*>|\n\s*/g, "")}</g></svg><span>Music Metrics</span>`;

const pairs = (entries: string[][], write: (entry: string[]) => string) =>
  entries.map(write).join("\n");

function body(language: Language, logo: string) {
  const t = landingTexts[language];
  const other = OTHER[language];
  return `<div id="landing" lang="${language}">
  <p class="offer" lang="${other}"><a href="${LANDING_PATHS[other]}" hreflang="${other}">${landingTexts[other].offer}</a></p>
  <header>
    <a class="brand" href="${LANDING_PATHS[language]}">${brand(logo)}</a>
    <nav>
      <a href="${LANDING_PATHS[other]}" hreflang="${other}" lang="${other}">${landingTexts[other].language}</a>
      <a href="${LOGIN_URL}" rel="nofollow">${t.login}</a>
    </nav>
  </header>
  <main>
    <section class="opening">
      <h1>${t.headline}</h1>
      <p class="lead">${t.lead}</p>
      <a class="login" href="${LOGIN_URL}" rel="nofollow">${t.loginWithSpotify}</a>
      <p class="note">${t.access(link)}</p>
      ${home(language, t)}
      <p class="note">${t.invented}</p>
    </section>
    <section class="shown">
      ${t.shown
        .map(
          ({ image, title, text, alt }) => `<article>
        <h2>${title}</h2>
        <p>${text}</p>
        ${phone(image, language, alt)}
      </article>`,
        )
        .join("\n      ")}
    </section>
    <section class="also">
      <h2>${t.alsoTitle}</h2>
      <dl>
        ${pairs(t.also, ([name, text]) => `<div><dt>${name}</dt><dd>${text}</dd></div>`)}
      </dl>
    </section>
    <section class="how">
      <h2>${t.howTitle}</h2>
      <ol>
        ${pairs(t.steps, ([name, text]) => `<li><h3>${name}</h3><p>${text}</p></li>`)}
      </ol>
      <a class="login" href="${LOGIN_URL}" rel="nofollow">${t.loginWithSpotify}</a>
    </section>
  </main>
  <footer>
    <p>${t.footer(link)}</p>
    <a href="${REPOSITORY}">${t.code}</a>
  </footer>
</div>
`;
}

function head(language: Language, css: string) {
  const t = landingTexts[language];
  const url = LANDING_URL + LANDING_PATHS[language];
  const app = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Music Metrics",
    url,
    description: t.description,
    inLanguage: language,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    author: { "@type": "Person", name: "Baptiste Miramont", url: AUTHOR },
  };
  return `<link rel="canonical" href="${url}">
  <link rel="alternate" hreflang="en" href="${LANDING_URL}${LANDING_PATHS.en}">
  <link rel="alternate" hreflang="fr" href="${LANDING_URL}${LANDING_PATHS.fr}">
  <link rel="alternate" hreflang="x-default" href="${LANDING_URL}${LANDING_PATHS.en}">
  <meta property="og:site_name" content="Music Metrics">
  <meta property="og:url" content="${url}">
  <meta property="og:locale" content="${LOCALES[language]}">
  <meta property="og:locale:alternate" content="${LOCALES[OTHER[language]]}">
  <script type="application/ld+json">${JSON.stringify(app).replaceAll("<", "\\u003c")}</script>
  <style>
${css}  </style>
  <!-- Whether the landing page shows, before the first paint and the intro -->
  <script src="/landing.js"></script>
  `;
}

// The files of the app wait for landing.js, which loads them at once for an
// account and after the screens for a visitor. Still named by the page, for the
// service worker to keep them and for update.ts to see a new version.
function holdApp(html: string) {
  const held = html
    .replaceAll(
      /<script defer src="(\/static\/[^"]+)"><\/script>/g,
      '<link rel="app-script" href="$1">',
    )
    .replaceAll(
      /<link href="(\/static\/[^"]+)" rel="prefetch">/g,
      '<link rel="app-prefetch" href="$1">',
    );
  if (!held.includes('rel="app-script"') || held.includes("<script defer")) {
    throw new Error("index.html loads the app in a way page.ts does not know");
  }
  return held;
}

export function landingPage(
  html: string,
  language: Language,
  { css, logo }: { css: string; logo: string },
) {
  const { title, description } = landingTexts[language];
  let page = replaceOnce(
    holdApp(html),
    '<html lang="en">',
    `<html lang="${language}">`,
  );
  page = replaceOnce(page, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  for (const name of ["title", "og:title", "twitter:title"]) {
    page = setMeta(page, name, title);
  }
  for (const name of ["description", "og:description", "twitter:description"]) {
    page = setMeta(page, name, description);
  }
  page = setMeta(page, "twitter:card", "summary_large_image");
  page = replaceOnce(page, /<noscript>[^<]*<\/noscript>/, "");
  page = replaceOnce(
    page,
    '<script src="/intro.js"></script>',
    `${head(language, css)}<script src="/intro.js"></script>`,
  );
  return replaceOnce(
    page,
    '<div id="intro"',
    `${body(language, logo)}  <div id="intro"`,
  );
}
