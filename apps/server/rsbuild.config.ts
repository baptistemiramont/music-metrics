import { defineConfig } from "@rsbuild/core";

export default defineConfig({
  output: {
    distPath: "./build",
    target: "node",
    // Served under /static by app.ts, the share image of the client among them.
    copy: [{ from: "./src/public", to: "public" }],
  },
});
