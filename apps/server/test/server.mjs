import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { createRsbuild } from "@rsbuild/core";

// Builds a module of the application and imports it, for the modules Node
// cannot import as they are: their own imports name no extension.
export async function importBuilt(entry, env = {}) {
  Object.assign(process.env, {
    API_ENDPOINT: "https://music.example/api",
    CLIENT_ENDPOINT: "https://music.example",
    SPOTIFY_PUBLIC: "public",
    SPOTIFY_SECRET: "secret",
    LOG_LEVEL: "error",
    ...env,
  });

  const distPath = await mkdtemp(join(tmpdir(), "music-metrics-"));
  after(() => rm(distPath, { recursive: true }));
  const rsbuild = await createRsbuild({
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    config: {
      logLevel: "error",
      source: { entry: { module: entry } },
      output: { target: "node", distPath, filename: { js: "[name].mjs" } },
      tools: { rspack: { output: { library: { type: "module" } } } },
    },
  });
  await rsbuild.build();
  return import(pathToFileURL(join(distPath, "module.mjs")));
}

// Builds the application and listens, without its database: only the routes that
// answer before reading it can be called.
export async function startServer(env = {}) {
  const { app } = await importBuilt("./src/app.ts", env);
  return serve(app);
}

// Listens with this application until the tests of the file are done.
export async function serve(app) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  after(() => {
    server.close();
    server.closeAllConnections();
  });
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}
