import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";
import { pluginBabel } from "@rsbuild/plugin-babel";
import { pluginLanding } from "./landing/plugin.ts";

export default defineConfig({
  html: { template: "./public/index.html" },
  output: { distPath: "./build" },
  // Each page is a script of its own, and index.html names them all for the
  // browser to fetch ahead: the service worker keeps what it names, so every
  // page opens offline, and an update of any of them is seen (update.ts).
  performance: { prefetch: { type: "all-chunks" } },
  splitChunks: {
    preset: "default",
    cacheGroups: {
      // The styles stay in a single file: in several, their order would follow
      // the pages visited, and with it which of two rules wins.
      styles: {
        name: "styles",
        type: "css/mini-extract",
        chunks: "all",
        enforce: true,
      },
    },
  },
  plugins: [
    pluginReact({ fastRefresh: true }),
    pluginLanding(),
    pluginBabel({
      include: /\.(?:jsx|tsx)$/,
      babelLoaderOptions(opts) {
        opts.plugins?.unshift("babel-plugin-react-compiler");
      },
    }),
  ],
});
