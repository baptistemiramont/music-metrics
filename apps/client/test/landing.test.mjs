import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { describe, it } from "node:test";

import { LANDING_PATHS } from "../landing/page.ts";
import { findUpdate } from "../src/services/update.ts";

const require = createRequire(import.meta.url);
const {
  loadApp,
  offersFrench,
  showsLanding,
} = require("../landing/landing.js");

const storage = (kept = {}) => ({ getItem: (key) => kept[key] ?? null });

// A browser tab opened on an address
function tab(address, { local, session, languages = ["en-US"] } = {}) {
  const { pathname, search } = new URL(address, "https://music.example");
  return {
    location: { pathname, search },
    localStorage: storage(local),
    sessionStorage: storage(session),
    navigator: { languages },
  };
}

describe("the landing page", () => {
  it("shows to a visitor, in both languages", () => {
    for (const address of [
      ...Object.values(LANDING_PATHS),
      "/fr/",
      "/?utm_source=search",
    ]) {
      assert.equal(showsLanding(tab(address)), true, address);
    }
  });

  it("leaves the pages of the app and the login to the app", () => {
    for (const address of ["/login", "/recap", "/french", "/settings/admin"]) {
      assert.equal(showsLanding(tab(address)), false, address);
    }
  });

  it("does not show to an account the device knows", () => {
    assert.equal(
      showsLanding(tab("/", { local: { "kept-account": "alex" } })),
      false,
    );
    assert.equal(
      showsLanding(tab("/", { local: { "remember-me": "true" } })),
      false,
    );
  });

  it("does not show as a login completes, the account not known yet", () => {
    assert.equal(showsLanding(tab("/?logged-in")), false);
  });

  it("does not show over the statistics of a public link", () => {
    assert.equal(showsLanding(tab("/?token=shared")), false);
    assert.equal(
      showsLanding(tab("/", { session: { publicToken: "shared" } })),
      false,
    );
  });

  it("offers French to a browser that prefers it to English", () => {
    const offered = (languages, address = "/") =>
      offersFrench(tab(address, { languages }));

    assert.equal(offered(["fr-CA", "en"]), true);
    assert.equal(offered(["de-DE", "fr", "en"]), true);
    assert.equal(offered(["en-GB", "fr"]), false);
    assert.equal(offered(["de-DE"]), false);
    assert.equal(offered(["frr", "en"]), false);
    assert.equal(offered(["fr"], "/fr"), false);
  });

  it("loads the app it held back without taking it for an update", () => {
    const path = "/static/js/index.19993dc78d.js";
    const served = `<head><link rel="app-script" href="${path}"></head>`;
    const loaded = [];
    loadApp({
      querySelectorAll: (selector) =>
        selector.includes("app-script")
          ? [{ href: `https://music.example${path}`, getAttribute: () => path }]
          : [],
      createElement: () => ({}),
      head: { append: (script) => loaded.push(script) },
    });

    assert.equal(loaded.length, 1);
    assert.equal(
      findUpdate(`${served}<script src="${loaded[0].src}"></script>`, served),
      null,
    );
  });
});
