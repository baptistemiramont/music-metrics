import { IncomingMessage } from "http";
import * as path from "path";

import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import morgan from "morgan";

import { router as indexRouter } from "./routes";
import { router as albumRouter } from "./routes/album";
import { router as artistRouter } from "./routes/artist";
import { router as globalRouter } from "./routes/global";
import { router as importRouter } from "./routes/importer";
import { router as metricsRouter } from "./routes/metrics";
import { router as notificationsRouter } from "./routes/notifications";
import { router as oauthRouter } from "./routes/oauth";
import { router as searchRouter } from "./routes/search";
import { spotifyRouters } from "./routes/spotify";
import { router as trackRouter } from "./routes/track";
import { router as versionsRouter } from "./routes/versions";
import { get } from "./tools/env";
import {
  ErrorTypeToHTTPCode,
  MusicMetricsError,
  NotFoundError,
} from "./tools/errors/error";
import { logger, LogLevelAccepts } from "./tools/logger";
import { measureRequestDuration, mountedAt } from "./tools/middleware";

const app = express();
const ALLOW_ALL_CORS =
  "i-want-a-security-vulnerability-and-want-to-allow-all-origins";

let corsValue: string[] | undefined = get("CORS")?.split(",") ?? [
  new URL(get("CLIENT_ENDPOINT")).origin,
];
if (corsValue?.[0] === ALLOW_ALL_CORS) {
  corsValue = undefined;
}

// Mask certain query params in logs
const maskedSearchParams: Record<string, Set<string>> = {
  "/oauth/spotify/callback": new Set(["code"]),
};

morgan.token<IncomingMessage & { originalUrl?: string }>("url", (req) => {
  try {
    const url = new URL(req.originalUrl ?? req.url!, "http://localhost");

    for (const param of url.searchParams.keys()) {
      if (maskedSearchParams[url.pathname]?.has(param)) {
        url.searchParams.set(param, "MASKED");
      }
    }
    return (
      url.pathname +
      (url.searchParams.size > 0 ? "?" + url.searchParams.toString() : "")
    );
  } catch {
    return req.originalUrl ?? req.url;
  }
});

app.use(measureRequestDuration);

app.use(
  cors({
    origin: corsValue ?? true,
    methods: ["GET", "PUT", "POST", "DELETE"],
    credentials: true,
  }),
);

app.use((_, res, next) => {
  // Apply security headers for the whole backend here

  // Apply a restrictive CSP for the server API just in case. As there isn't any
  // HTML content here, "default-src 'none'" is a good deny-all default in case
  // an attacker tries something funny.
  // "frame-ancestors 'none'" is required because frame-ancestors doesn't fall
  // back to default-src and nobody has legitimate business framing the backend.
  res.header(
    "Content-Security-Policy",
    "default-src 'none'; object-src 'none'; frame-ancestors 'none';",
  );

  // Prevent MIME sniffing in browsers
  res.header("X-Content-Type-Options", "nosniff");
  next();
});

if (LogLevelAccepts("info")) {
  app.use(morgan("dev"));
}
app.use(cookieParser());
app.use("/static", express.static(path.join(import.meta.dirname, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const routers: [string, express.Router][] = [
  ["/", indexRouter],
  ["/oauth", oauthRouter],
  ...spotifyRouters.map((router): [string, express.Router] => [
    "/spotify",
    router,
  ]),
  ["/global", globalRouter],
  ["/artist", artistRouter],
  ["/album", albumRouter],
  ["/track", trackRouter],
  ["/versions", versionsRouter],
  ["/search", searchRouter],
  ["/notifications", notificationsRouter],
  ["/", importRouter],
  ["/", metricsRouter],
];
for (const [mountPath, router] of routers) {
  app.use(mountPath, mountedAt(mountPath), router);
}

app.use(() => {
  throw new NotFoundError();
});

// Every error is answered here, by its code alone: the details of the
// unexpected ones stay in the logs.
app.use((error: any, req: any, res: any, next: any) => {
  if (!error) {
    return next();
  }
  if (!(error instanceof MusicMetricsError)) {
    logger.error(error);
    return res.status(500).send({ code: "UNKNOWN" });
  }
  const status = ErrorTypeToHTTPCode[error.type];
  // A refusal is part of the use of the app, unlike a failure.
  if (status >= 500) {
    logger.error(error);
  } else {
    logger.debug(`${req.method} ${req.path} refused: ${error.body.code}`);
  }
  return res.status(status).send(error.body);
});

export { app, routers };
