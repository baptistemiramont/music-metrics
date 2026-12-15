import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { createRsbuild } from "@rsbuild/core";

// Builds the application and listens, without its database: only the routes that
// answer before reading it can be called.
export async function startServer(env = {}) {
  Object.assign(process.env, {
    API_ENDPOINT: "https://music.example/api",
    CLIENT_ENDPOINT: "https://music.example",
    SPOTIFY_PUBLIC: "public",
    SPOTIFY_SECRET: "secret",
    LOG_LEVEL: "error",
    ...env,
  });

  const build = await mkdtemp(join(tmpdir(), "music-metrics-"));
  const rsbuild = await createRsbuild({
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    config: {
      logLevel: "error",
      source: { entry: { app: "./src/app.ts" } },
      output: {
        target: "node",
        distPath: build,
        filename: { js: "[name].mjs" },
      },
      tools: { rspack: { output: { library: { type: "module" } } } },
    },
  });
  await rsbuild.build();
  const { app } = await import(pathToFileURL(join(build, "app.mjs")));

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  after(async () => {
    server.close();
    server.closeAllConnections();
    await rm(build, { recursive: true });
  });
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}
