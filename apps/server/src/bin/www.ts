import http from "http";

import { app } from "../app";
import { connect } from "../database";
import { dbLoop } from "../spotify/looper";
import { get, getWithDefault } from "../tools/env";
import {
  isAnyImportRunning,
  removeUnclaimedImportFiles,
  resumeImportsAtStart,
} from "../tools/importers/importer";
import { detailLookupLoop } from "../tools/detailLookups";
import { genreLookupLoop } from "../tools/genreLookups";
import { isrcLookupLoop } from "../tools/isrcLookups";
import { logger } from "../tools/logger";
import { notificationLoop } from "../tools/notifications/notify";

export function startServer() {
  const port = getWithDefault("PORT", 8080);
  app.set("port", port);

  const server = http.createServer(app);

  function onError(error: any) {
    if (error.syscall !== "listen") {
      throw error;
    }

    const bind = `Port ${port}`;

    // handle specific listen errors with friendly messages
    switch (error.code) {
      case "EACCES":
        console.error(`${bind} requires elevated privileges`);
        process.exit(1);
        break;
      case "EADDRINUSE":
        console.error(`${bind} is already in use`);
        process.exit(1);
        break;
      default:
        throw error;
    }
  }

  function onListening() {
    const addr = server.address();
    const bind =
      typeof addr === "string" ? `pipe ${addr}` : `port ${addr?.port}`;
    logger.debug(`Listening on ${bind}`);
  }

  connect()
    .then(async () => {
      await removeUnclaimedImportFiles().catch(logger.error);
      server.listen(port);
      server.on("error", onError);
      server.on("listening", onListening);
      resumeImportsAtStart().catch(logger.error);
      const domain = get("CLIENT_ENDPOINT");
      if (domain.toLowerCase().includes("spotify")) {
        logger.warn(
          "Spotify was detected in CLIENT_ENDPOINT, Google might mark your entire domain as deceptive. https://github.com/Yooooomi/your_spotify/pull/254",
        );
      }
      dbLoop().catch(logger.error);
      isrcLookupLoop().catch(logger.error);
      detailLookupLoop(isAnyImportRunning).catch(logger.error);
      genreLookupLoop().catch(logger.error);
      notificationLoop().catch(logger.error);
    })
    .catch(console.error);
}
