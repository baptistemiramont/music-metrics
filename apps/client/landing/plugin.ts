// Writes the landing page beside the client it builds, in a folder that
// variables.sh puts in the place of index.html where LANDING_URL is set, and
// takes away elsewhere (documents/adr/0007).

import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { LANGUAGES } from "@music-metrics/contract";
import type { RsbuildPlugin } from "@rsbuild/core";

import { LANDING_PATHS, LANDING_URL, landingPage } from "./page.ts";

// The declarations of a selector of index.css, for the page to take the colors
// of the app without waiting for its styles
function declarations(css: string, selector: string) {
  const [, block] = css.split(`\n${selector} {`);
  if (!block) {
    throw new Error(`index.css holds no ${selector}`);
  }
  return block.slice(0, block.indexOf("\n}"));
}

function withColors(landing: string, app: string) {
  const [light, dark] = [".light-vars", ".dark-vars"].map((theme) =>
    declarations(app, theme),
  );
  return `#landing {${declarations(app, ":root")}${light}
}
@media (prefers-color-scheme: dark) {
  #landing {${dark}
  }
}
${landing}`;
}

const sitemap = () => {
  const addresses = LANGUAGES.map((language) => ({
    language,
    url: LANDING_URL + LANDING_PATHS[language],
  }));
  const alternates = addresses
    .map(
      ({ language, url }) =>
        `    <xhtml:link rel="alternate" hreflang="${language}" href="${url}"/>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${addresses.map(({ url }) => `  <url>\n    <loc>${url}</loc>\n${alternates}\n  </url>`).join("\n")}
</urlset>
`;
};

export const pluginLanding = (): RsbuildPlugin => ({
  name: "music-metrics:landing",
  setup(api) {
    api.onAfterBuild(async () => {
      const { distPath, rootPath } = api.context;
      const source = join(rootPath, "landing");
      const target = join(distPath, "landing");
      const read = (...path: string[]) => readFile(join(...path), "utf8");

      const html = await read(distPath, "index.html");
      const css = withColors(
        await read(source, "landing.css"),
        await read(rootPath, "src/index.css"),
      );
      const logo = await read(rootPath, "public/logo.svg");
      const robots = await read(distPath, "robots.txt");

      await mkdir(target, { recursive: true });
      await Promise.all([
        writeFile(
          join(target, "index.html"),
          landingPage(html, "en", { css, logo }),
        ),
        writeFile(
          join(target, "fr.html"),
          landingPage(html, "fr", { css, logo }),
        ),
        writeFile(join(target, "sitemap.xml"), sitemap()),
        writeFile(
          join(target, "robots.txt"),
          `${robots.trimEnd()}\n\nSitemap: ${LANDING_URL}/sitemap.xml\n`,
        ),
        cp(join(source, "landing.js"), join(target, "landing.js")),
        cp(join(source, "images"), join(target, "images"), { recursive: true }),
      ]);
    });
  },
});
