import { hrtime } from "process";

import { NextFunction, Request, Response } from "express";
import { verify } from "jsonwebtoken";
import { Types } from "mongoose";
import { z } from "zod";

import { getUserFromField, getGlobalPreferences } from "../database";
import { getUserImporterState } from "../database/queries/importer";
import { getPrivateData } from "../database/queries/privateData";
import { SpotifyAPI } from "./apis/spotifyApi";
import { MusicMetricsError } from "./errors/error";
import { canUserImport } from "./importers/importer";
import { logger } from "./logger";
import { Metrics } from "./metrics";
import {
  GlobalPreferencesRequest,
  LoggedRequest,
  MountedRequest,
  OptionalLoggedRequest,
  SpotifyRequest,
} from "./types";

class ValidationError extends MusicMetricsError {
  type = "MALFORMED" as const;

  constructor(validationError: Error) {
    super("Validation error", { cause: validationError });
  }
}

class NotLoggedError extends MusicMetricsError {
  type = "UNAUTHORIZED" as const;
  code = "NOT_LOGGED";
}

class NotAdminError extends MusicMetricsError {
  type = "FORBIDDEN" as const;
  code = "NOT_ADMIN";
}

export const validate = <
  Z extends z.ZodObject | z.ZodDiscriminatedUnion<any, any>,
>(
  payload: any,
  schema: Z,
): z.infer<Z> => {
  try {
    let value;
    if ("extend" in schema) {
      value = schema.extend({ token: z.string().optional() }).parse(payload);
    } else {
      value = schema
        .and(z.object({ token: z.string().optional() }))
        .parse(payload);
    }
    return value;
  } catch (e) {
    logger.error(e);
    throw new ValidationError(e);
  }
};

const baselogged = async (req: Request, useQueryToken = false) => {
  const { token: queryToken } = req.query;

  if (useQueryToken && queryToken && typeof queryToken === "string") {
    const user = await getUserFromField("publicToken", queryToken, false);
    if (user) {
      return user;
    }
  }

  const auth = req.cookies.token;
  if (!auth) {
    return null;
  }

  try {
    const privateData = await getPrivateData();
    if (!privateData?.jwtPrivateKey) {
      throw new Error("No private data found, cannot sign JWT");
    }
    const jwtUser = verify(auth, privateData.jwtPrivateKey) as {
      userId: string;
    };

    if (typeof jwtUser.userId !== "string") {
      return null;
    }

    const user = await getUserFromField(
      "_id",
      new Types.ObjectId(jwtUser.userId),
      false,
    );

    if (!user) {
      return null;
    }
    return user;
  } catch {
    return null;
  }
};

export const logged = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = await baselogged(req, false);
  if (!user) {
    throw new NotLoggedError();
  }
  (req as LoggedRequest).user = user;
  next();
};

export const isLoggedOrGuest = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = await baselogged(req, true);
  if (!user) {
    throw new NotLoggedError();
  }
  (req as LoggedRequest).user = user;
  next();
};

export const optionalLoggedOrGuest = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = await baselogged(req, true);
  (req as OptionalLoggedRequest).user = user;
  next();
};

export const admin = (req: Request, res: Response, next: NextFunction) => {
  const { user } = req as LoggedRequest;

  if (!user) {
    throw new NotLoggedError();
  }

  if (!user.admin) {
    throw new NotAdminError();
  }
  next();
};

export const withHttpClient = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { user } = req as LoggedRequest;

  const client = new SpotifyAPI(user._id.toString());
  (req as SpotifyRequest & LoggedRequest).client = client;
  next();
};

export const withGlobalPreferences = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const pref = await getGlobalPreferences();
  if (!pref) {
    throw new Error(
      "No global preferences, this is critical, try restarting the app",
    );
  }
  (req as GlobalPreferencesRequest).globalPreferences = pref;
  next();
};

export class AlreadyImportingError extends MusicMetricsError {
  type = "CONFLICT" as const;
  code = "ALREADY_IMPORTING";
}

// Before the files of an import are stored: also while an import reads its
// own, which has no state yet, or while the account is deleted.
export const notAlreadyImporting = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { user } = req as LoggedRequest;
  const userId = user._id.toString();
  const imports = await getUserImporterState(userId);
  if (
    !canUserImport(userId) ||
    imports.some((imp) => imp.status === "progress")
  ) {
    throw new AlreadyImportingError();
  }
  next();
};

// Keeps where a router is mounted: Express forgets it as soon as a handler of
// the router throws, before the request is measured.
export const mountedAt =
  (path: string) => (req: Request, _res: Response, next: NextFunction) => {
    (req as MountedRequest).mountPath = path;
    next();
  };

// The route as it is declared, and a single name for the addresses no route
// answers. Every endpoint measured stays in memory until the server restarts:
// the address itself would let requests fill it.
const getEndpoint = (req: Request) => {
  if (!req.route) {
    return "other";
  }
  const { mountPath } = req as MountedRequest;
  return mountPath === "/" ? req.route.path : mountPath + req.route.path;
};

const MEASURE_METHODS = ["GET", "POST", "PATCH", "PUT", "DELETE"];

export const measureRequestDuration = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!MEASURE_METHODS.includes(req.method)) {
    return next();
  }
  const start = hrtime.bigint();
  res.on("finish", () => {
    const duration = Number(hrtime.bigint() - start);
    const endpoint = getEndpoint(req);
    Metrics.httpRequestDurationNanoseconds
      .labels(req.method, endpoint, res.statusCode.toString())
      .set(duration);
    Metrics.httpRequestsTotal
      .labels(req.method, endpoint, res.statusCode.toString())
      .inc();
  });
  next();
};

class TooManyPendingRequestsError extends MusicMetricsError {
  type = "UNAVAILABLE" as const;
  code = "TOO_MANY_PENDING_REQUESTS";
}

const MAX_PENDING_REQUESTS = 20;

// For the routes open to anyone that wait for another service: each request
// stays in memory until its turn comes, even once its client is gone, so those
// beyond the limit are refused.
export const limitPending = (
  handler: (req: Request, res: Response) => Promise<unknown>,
) => {
  let pending = 0;
  return async (req: Request, res: Response) => {
    if (pending >= MAX_PENDING_REQUESTS) {
      throw new TooManyPendingRequestsError();
    }
    pending += 1;
    try {
      await handler(req, res);
    } finally {
      pending -= 1;
    }
  };
};

class AffinityNotAllowedError extends MusicMetricsError {
  type = "UNAUTHORIZED" as const;
  code = "AFFINITY_NOT_ALLOWED";

  constructor() {
    super("Affinity is not allowed");
  }
}

// For a route that reads the listens of other accounts for some of its requests
// only. The routes that always do take affinityAllowed.
export const assertAffinityAllowed = async () => {
  const globalPreferences = await getGlobalPreferences();
  if (!globalPreferences?.allowAffinity) {
    throw new AffinityNotAllowedError();
  }
};

export const affinityAllowed = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  await assertAffinityAllowed();
  next();
};
