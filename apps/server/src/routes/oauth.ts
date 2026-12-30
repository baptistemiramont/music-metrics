import { SpotifyMe } from "@music-metrics/contract";
import { Request, Response, Router } from "express";
import { decode, sign } from "jsonwebtoken";
import { z } from "zod";

import {
  createUser,
  getUserCount,
  getUserFromField,
  storeInUser,
} from "../database";
import { getPrivateData } from "../database/queries/privateData";
import { answer } from "../tools/answer";
import { requestSource } from "../tools/apis/requestSource";
import { get, getWithDefault } from "../tools/env";
import { MusicMetricsError } from "../tools/errors/error";
import { logger } from "../tools/logger";
import {
  limitPending,
  logged,
  validate,
  withGlobalPreferences,
  withHttpClient,
} from "../tools/middleware";
import { loginFailureUrl } from "../tools/oauth/failure";
import { spotifyProvider } from "../tools/oauth/Provider";
import { GlobalPreferencesRequest, SpotifyRequest } from "../tools/types";

export const router = Router();

function storeTokenInCookie(
  request: Request,
  response: Response,
  token: string,
) {
  // Kept until the token expires rather than until the browser closes, so
  // that the installed app opens logged in.
  const expiresAt = decode(token, { json: true })?.exp;
  response.cookie("token", token, {
    sameSite: "strict",
    httpOnly: true,
    secure: request.secure,
    expires: expiresAt ? new Date(expiresAt * 1000) : undefined,
  });
}

const OAUTH_COOKIE_NAME = "oauth";
const spotifyCallbackOAuthCookie = z.object({ state: z.string() });
type OAuthCookie = z.infer<typeof spotifyCallbackOAuthCookie>;

router.get("/spotify", async (req, res) => {
  const isOffline = get("OFFLINE_DEV_ID");
  if (isOffline) {
    const privateData = await getPrivateData();
    if (!privateData?.jwtPrivateKey) {
      throw new Error("No private data found, cannot sign JWT");
    }
    const token = sign({ userId: isOffline }, privateData.jwtPrivateKey, {
      expiresIn: getWithDefault("COOKIE_VALIDITY_MS", "1h") as `${number}`,
    });
    storeTokenInCookie(req, res, token);
    res.status(204).end();
    return;
  }
  const { url, state } = await spotifyProvider.getRedirect();
  const oauthCookie: OAuthCookie = { state };

  res.cookie(OAUTH_COOKIE_NAME, oauthCookie, {
    sameSite: "lax",
    httpOnly: true,
    secure: req.secure,
  });

  res.redirect(url);
});

const spotifyCallback = z.object({ code: z.string(), state: z.string() });

router.get(
  "/spotify/callback",
  withGlobalPreferences,
  limitPending(async (req, res) => {
    const { query, globalPreferences } = req as GlobalPreferencesRequest;

    let redirectUrl = get("CLIENT_ENDPOINT");
    try {
      // Without a code when the access is refused on Spotify.
      const { code, state } = validate(query, spotifyCallback);
      const cookie = spotifyCallbackOAuthCookie.parse(
        req.cookies[OAUTH_COOKIE_NAME],
      );

      if (state !== cookie.state) {
        throw new Error("State does not match");
      }

      const infos = await spotifyProvider.exchangeCode(code, cookie.state);

      const client = spotifyProvider.getHttpClient(infos.accessToken);
      const { data: spotifyMe } = await requestSource.run("logins", () =>
        client.get<SpotifyMe>("/me", { priority: "high" }),
      );
      let user = await getUserFromField("spotifyId", spotifyMe.id, false);
      if (!user) {
        if (!globalPreferences.allowRegistrations) {
          return res.redirect(
            `${get("CLIENT_ENDPOINT")}/registrations-disabled`,
          );
        }
        const nbUsers = await getUserCount();
        user = await createUser(
          spotifyMe.display_name,
          spotifyMe.id,
          nbUsers === 0,
        );
      }
      await storeInUser("_id", user._id, infos);
      const privateData = await getPrivateData();
      if (!privateData?.jwtPrivateKey) {
        throw new Error("No private data found, cannot sign JWT");
      }
      const token = sign(
        { userId: user._id.toString() },
        privateData.jwtPrivateKey,
        {
          expiresIn: getWithDefault("COOKIE_VALIDITY_MS", "1h") as `${number}`,
        },
      );
      storeTokenInCookie(req, res, token);
      // The landing page would show again until the account is known
      // (apps/client/landing/landing.js)
      redirectUrl = `${get("CLIENT_ENDPOINT")}/?logged-in`;
    } catch (e) {
      logger.error(e);
      redirectUrl = loginFailureUrl(e);
    } finally {
      res.clearCookie(OAUTH_COOKIE_NAME);
    }
    return res.redirect(redirectUrl);
  }),
);

class SpotifyAccountError extends MusicMetricsError {
  type = "UNKNOWN" as const;
  code = "SPOTIFY_ERROR";
}

router.get("/spotify/me", logged, withHttpClient, async (req, res) => {
  const { client } = req as SpotifyRequest;

  try {
    const me = await client.me();
    answer<SpotifyMe>(res)(me);
  } catch (e) {
    throw new SpotifyAccountError("Spotify did not give the account", {
      cause: e,
    });
  }
});
