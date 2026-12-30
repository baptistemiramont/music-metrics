import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { loadConfig, createRsbuild, mergeRsbuildConfig } from "@rsbuild/core";

const { shellAssets } = createRequire(import.meta.url)("../public/sw-rules.js");

const cwd = fileURLToPath(new URL("..", import.meta.url));
const origin = "https://music.example";
// In bytes, above the 2.1 MB the scripts take and far under the 9 MB they take
// when each page holds the libraries
const MOST_SCRIPTS = 2_500_000;

describe("the production build of the client", () => {
  let distPath;
  let html;
  // The scripts and the styles built, by their path, and their size
  const files = new Map();

  before(async () => {
    distPath = await mkdtemp(join(tmpdir(), "music-metrics-client-"));
    const { content } = await loadConfig({ cwd });
    const rsbuild = await createRsbuild({
      cwd,
      config: mergeRsbuildConfig(content, {
        mode: "production",
        logLevel: "error",
        output: { distPath, cleanDistPath: true },
      }),
    });
    await rsbuild.build();
    html = await readFile(join(distPath, "index.html"), "utf8");
    for (const kind of ["js", "css"]) {
      const folder = join(distPath, "static", kind);
      for (const name of await readdir(folder, { recursive: true })) {
        if (name.endsWith(`.${kind}`)) {
          const { size } = await stat(join(folder, name));
          files.set(`/static/${kind}/${name}`, size);
        }
      }
    }
  });

  after(() => rm(distPath, { recursive: true, force: true }));

  const sizeOf = (paths) =>
    paths.reduce((sum, path) => sum + files.get(path), 0);
  const built = (extension) =>
    [...files.keys()].filter((path) => path.endsWith(extension));

  it("opens on less than half of its scripts, the rest left to the pages", () => {
    const opening = [...html.matchAll(/<script[^>]* src="(\/static\/[^"]+)"/g)];

    assert.ok(opening.length > 0);
    assert.ok(
      sizeOf(opening.map(([, path]) => path)) < sizeOf(built(".js")) / 2,
    );
  });

  // The service worker keeps what index.html names, and forgets the others
  it("names every script and style in index.html, so that every page opens offline", () => {
    const kept = shellAssets(html, origin);

    assert.deepEqual(
      [...files.keys()].filter((path) => !kept.includes(origin + path)),
      [],
    );
  });

  // variables.sh fills it there, with the token the deployment sets
  it("leaves the verification of Google empty, for no instance to carry another's", () => {
    assert.match(html, /<meta name="google-site-verification" content="">/);
  });

  it("does not repeat the libraries from a page to another", () => {
    assert.ok(sizeOf(built(".js")) < MOST_SCRIPTS);
  });

  describe("the landing page", () => {
    const read = (name) => readFile(join(distPath, "landing", name), "utf8");
    const ofLanguage = {
      en: { file: "index.html", url: "__LANDING_URL__/" },
      fr: { file: "fr.html", url: "__LANDING_URL__/fr" },
    };

    for (const [language, { file, url }] of Object.entries(ofLanguage)) {
      it(`reads without a script, at its own address, in ${language}`, async () => {
        const page = await read(file);

        assert.match(page, new RegExp(`<html lang="${language}">`));
        assert.equal(page.match(/<h1>/g).length, 1);
        assert.match(page, /<meta name="google-site-verification" content="">/);
        assert.ok(page.includes(`<link rel="canonical" href="${url}">`));
        for (const other of Object.keys(ofLanguage)) {
          assert.ok(
            page.includes(
              `hreflang="${other}" href="${ofLanguage[other].url}"`,
            ),
          );
        }
      });

      it(`loads the app and nothing else to keep offline, in ${language}`, async () => {
        const page = await read(file);

        assert.deepEqual(
          shellAssets(page, origin).filter(
            (path) => !path.endsWith("/landing.js"),
          ),
          shellAssets(html, origin),
        );
      });

      it(`names only screens it has, in ${language}`, async () => {
        const images = [
          ...(await read(file)).matchAll(/(?:src|srcset)="\/images\/([^"]+)"/g),
        ].map(([, name]) => name);

        assert.ok(images.length > 0);
        const kept = await readdir(join(distPath, "landing", "images"));
        assert.deepEqual(
          images.filter((name) => !kept.includes(name)),
          [],
        );
      });
    }

    it("is told to the search engines in both languages", async () => {
      const sitemap = await read("sitemap.xml");
      assert.deepEqual(
        [...sitemap.matchAll(/<loc>([^<]+)</g)].map(([, url]) => url),
        [ofLanguage.en.url, ofLanguage.fr.url],
      );
      assert.match(
        await read("robots.txt"),
        /^Sitemap: __LANDING_URL__\/sitemap\.xml$/m,
      );
    });

    it("leaves index.html without it, for the instances that show the login", () => {
      assert.doesNotMatch(html, /id="landing"|landing\.js/);
    });
  });

  // In several files, their order would follow the pages visited, and with it
  // which of two rules wins
  it("holds its styles in a single file", () => {
    assert.equal(built(".css").length, 1);
  });
});
