import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// The variables one selector of index.css declares.
function variables(selector) {
  const css = read("src/index.css");
  const start = css.indexOf(`\n${selector} {`);
  const block = css.slice(start, css.indexOf("\n}", start));
  return Object.fromEntries(
    [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value.trim(),
    ]),
  );
}

function theme(selector) {
  const all = { ...variables(":root"), ...variables(selector) };
  return (name) => {
    let value = all[name];
    while (value?.startsWith("var(")) {
      value = all[value.slice(4, -1)];
    }
    assert.match(value ?? "", /^#[0-9a-f]{6}$/i, `${name} of ${selector}`);
    return value;
  };
}

// The contrast ratio of the WCAG.
function contrast(first, second) {
  const [dark, light] = [first, second]
    .map((hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
        return channel <= 0.04045
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    })
    .sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

const TEXT = 4.5;
const GRAPHIC = 3;
const series = Array.from({ length: 8 }, (_, i) => `--series-${i + 1}`);

for (const selector of [".dark-vars", ".light-vars"]) {
  describe(`the colors of ${selector}`, () => {
    const color = theme(selector);
    const readable = (name, ground, minimum) => {
      const ratio = contrast(color(name), color(ground));
      assert.ok(
        ratio >= minimum,
        `${name} on ${ground}: ${ratio.toFixed(2)}, under ${minimum}`,
      );
    };

    it("keep the texts readable on the page, the cards and the rows", () => {
      for (const ground of [
        "--content-background",
        "--background",
        "--hover",
        "--selected",
      ]) {
        readable("--text-on-light", ground, TEXT);
        readable("--text-grey", ground, TEXT);
      }
    });

    it("keep the states readable on the cards", () => {
      for (const state of ["--positive", "--negative", "--warning"]) {
        readable(state, "--background", TEXT);
      }
    });

    it("keep what is written on a colored ground readable", () => {
      readable("--on-primary", "--primary", TEXT);
      readable("--on-accent", "--accent", TEXT);
      readable("--on-accent-grey", "--accent", TEXT);
    });

    it("keep the charts visible on the cards", () => {
      for (const mark of [
        "--primary",
        "--chart-soft",
        "--series-rest",
        ...series,
      ]) {
        readable(mark, "--background", GRAPHIC);
      }
    });

    it("keep the flames of the streak visible on the page", () => {
      for (const flame of ["--primary", "--text-grey", ...series]) {
        readable(flame, "--content-background", GRAPHIC);
      }
    });
  });
}

describe("the colors outside of the stylesheet", () => {
  const dark = theme(".dark-vars")("--content-background");
  const light = theme(".light-vars")("--content-background");

  it("are the same in the palette of MUI", () => {
    const source = read("src/services/theme.ts");
    for (const [name, selector] of [
      ["dark", ".dark-vars"],
      ["light", ".light-vars"],
    ]) {
      const [, palette] = source.match(
        new RegExp(`const ${name} = (\\{[\\s\\S]*?\\n\\});`),
      );
      const color = theme(selector);
      assert.deepEqual(palette.match(/#\w{6}/g), [
        color("--primary"),
        color("--on-primary"),
        color("--content-background"),
        color("--background"),
        color("--text-on-light"),
        color("--text-grey"),
        color("--border-color"),
      ]);
    }
  });

  it("open the page on the ground of its theme", () => {
    const html = read("public/index.html");
    const metas = Object.fromEntries(
      [
        ...html.matchAll(
          /name="theme-color" content="(#\w+)" media="\(prefers-color-scheme: (\w+)\)"/g,
        ),
      ].map(([, color, scheme]) => [scheme, color]),
    );
    assert.deepEqual(metas, { light, dark });
  });

  it("open the installed app on the dark ground", () => {
    const manifest = JSON.parse(read("public/manifest.json"));
    assert.equal(manifest.theme_color, dark);
    assert.equal(manifest.background_color, dark);
  });

  it("draw the intro of the launch on the dark ground, in the colors of the logo", () => {
    const color = theme(".dark-vars");
    const html = read("public/index.html");
    const logo = html.slice(html.indexOf('<div id="intro"'));
    assert.equal(
      html.match(/\.intro-plays #intro \{[^}]*background-color: (#\w{6})/)[1],
      dark,
    );
    assert.equal(
      html.match(/#intro span \{[^}]*\scolor: (#\w{6})/)[1],
      color("--text-on-dark"),
    );
    assert.equal(logo.match(/stroke="(#\w{6})"/)[1], color("--accent"));
    assert.deepEqual(
      [
        ...logo.slice(0, logo.indexOf("</svg>")).matchAll(/fill="(#\w{6})"/g),
      ].map(([, fill]) => fill),
      [color("--dot"), color("--dot"), color("--dot")],
    );
    assert.equal(
      read("public/intro.js").match(/INTRO_GROUND = "(#\w{6})"/)[1],
      dark,
    );
  });
});
