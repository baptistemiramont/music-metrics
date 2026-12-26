import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findUpdate } from "../src/services/update.ts";

// The head of index.html as rsbuild writes it, for a build of the client.
const page = (script, style) => `<head>
  <link rel="icon" href="/favicon.ico" />
  <link rel="manifest" href="/manifest.json" crossorigin="use-credentials" />
  <script src="/variables.js"></script>
  <meta property="og:image" content="https://music.example/api/static/music_metrics_1200.png">
<script defer src="/static/js/index.${script}.js"></script><link href="/static/css/index.${style}.css" rel="stylesheet"></head>`;

describe("the update a page left open finds", () => {
  const running = page("dc890f40f1", "b83e6fe926");

  it("finds none when the server serves the client that runs", () => {
    assert.equal(findUpdate(running, page("dc890f40f1", "b83e6fe926")), null);
  });

  it("finds one when the script changed", () => {
    assert.notEqual(
      findUpdate(running, page("19993dc78d", "b83e6fe926")),
      null,
    );
  });

  it("finds one when only the styles changed", () => {
    assert.notEqual(
      findUpdate(running, page("dc890f40f1", "018b9ac03d")),
      null,
    );
  });

  it("finds none in a page that is not the client, as a captive portal", () => {
    const portal = `<html><head><link href="/portal.css" rel="stylesheet"></head></html>`;

    assert.equal(findUpdate(running, portal), null);
  });

  it("ignores what the page added to its head while it runs", () => {
    const head = running.replace(
      "</head>",
      `<style data-emotion="css">.css-1{color:red}</style><link rel="preload" as="image" href="/static/image/logo.5a1c3e.png"></head>`,
    );

    assert.equal(findUpdate(head, page("dc890f40f1", "b83e6fe926")), null);
  });

  it("ignores the script of a page opened since, which index.html fetches ahead", () => {
    const withPage = running.replace(
      "</head>",
      `<link href="/static/js/async/7.30c961e813.js" rel="prefetch"></head>`,
    );
    const opened = withPage.replace(
      "</head>",
      `<script charset="utf-8" src="/static/js/async/7.30c961e813.js"></script></head>`,
    );

    assert.equal(findUpdate(opened, withPage), null);
  });

  it("finds one when only the script of a page changed", () => {
    const withPage = (script) =>
      running.replace(
        "</head>",
        `<link href="/static/js/async/7.${script}.js" rel="prefetch"></head>`,
      );

    assert.notEqual(
      findUpdate(withPage("30c961e813"), withPage("88fcaba502")),
      null,
    );
  });

  it("names an update by its files, whatever their order", () => {
    const reordered = `<head><link href="/static/css/index.018b9ac03d.css" rel="stylesheet"><script defer src="/static/js/index.19993dc78d.js"></script></head>`;

    assert.equal(
      findUpdate(running, reordered),
      findUpdate(running, page("19993dc78d", "018b9ac03d")),
    );
  });

  it("names two updates apart, so that a dismissed one does not hide the next", () => {
    assert.notEqual(
      findUpdate(running, page("19993dc78d", "b83e6fe926")),
      findUpdate(running, page("7e2a90c4b1", "b83e6fe926")),
    );
  });
});
