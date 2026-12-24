import { mongo } from "mongoose";

import { getCloseTrackId, getUser, getUserCount } from "../database";
import { getAdminUser } from "../database/queries/tools";
import { NewListen } from "../database/queries/listens";
import { RecentlyPlayedTrack } from "../database/schemas/track";
import { User } from "../database/schemas/user";
import { HttpError, QuotaExceededError } from "../tools/apis/queueHttpClient";
import { requestSource } from "../tools/apis/requestSource";
import { SpotifyAPI } from "../tools/apis/spotifyApi";
import { logger } from "../tools/logger";
import {
  notifyAccessRefused,
  rearmAccessRefused,
} from "../tools/notifications/notify";
import { retryPromise, wait } from "../tools/retry";
import {
  completeArtists,
  getTracksAlbumsArtists,
  storeIterationOfLoop,
} from "./dbTools";

const RETRY = 10;

const loop = async (user: User) => {
  logger.info(`[${user.username}]: refreshing...`);

  if (!user.accessToken) {
    logger.error(
      `User ${user.username} has not access token, please relog to Spotify`,
    );
    return;
  }

  const url = `/me/player/recently-played?after=${
    user.lastTimestamp - 1000 * 60 * 60 * 2
  }`;
  const spotifyApi = new SpotifyAPI(user._id.toString());

  const items: RecentlyPlayedTrack[] = [];
  let nextUrl = url;

  do {
    const response = await retryPromise(
      () => spotifyApi.raw(nextUrl),
      RETRY,
      30,
    );
    const { data } = response;
    items.push(...data.items);
    nextUrl = data.next;
  } while (nextUrl);

  const lastTimestamp = Date.now();

  if (items.length === 0) {
    logger.info(`[${user.username}]: no new music`);
    return;
  }

  const spotifyTracks = items.map((e) => e.track);
  const { tracks, albums, artists, primaryIdOf } = await getTracksAlbumsArtists(
    user._id.toString(),
    spotifyTracks,
  );
  const listens: NewListen[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]!;
    const date = new Date(item.played_at);
    const id = primaryIdOf(item.track.id);
    const duplicate = await getCloseTrackId(user._id.toString(), id, date, 30);
    if (duplicate.length === 0) {
      listens.push({
        played_at: new Date(item.played_at),
        durationMs: item.track.duration_ms,
        albumId: item.track.album.id,
        artistIds: item.track.artists.map((e) => e.id),
        id,
      });
    }
  }
  await storeIterationOfLoop(
    user._id.toString(),
    lastTimestamp,
    tracks,
    albums,
    artists,
    listens,
  );
  logger.info(
    `[${user.username}]: ${tracks.length} tracks, ${albums.length} albums, ${artists.length} artists`,
  );
};

// How often the listens are retrieved, and the incomplete artists completed.
// Spotify returns the last 50 listens, hours of music: every 10 minutes misses
// none of them while requests go through, for a fifth of the requests of the
// former 2 minutes, under which the Spotify quota of /me once ran out for 14
// hours.
const LOOP_INTERVAL_MS = 10 * 60 * 1000;
const ARTISTS_COMPLETED_PER_LOOP = 20;

const completeIncompleteArtists = async () => {
  const admin = await getAdminUser();
  if (!admin) {
    return;
  }
  try {
    await completeArtists(admin._id.toString(), ARTISTS_COMPLETED_PER_LOOP);
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      logger.debug(`Incomplete artists wait: ${error.message}`);
      return;
    }
    logger.error("Could not complete artists", error);
  }
};

export const isDatabaseUnreachable = (error: unknown) =>
  error instanceof mongo.MongoServerSelectionError;

// Whether Spotify refuses the account itself, until it logs in again: its
// access was revoked, or it is no longer among the users of the application.
// An outage or the network fails otherwise.
export const isAccessRefused = (error: unknown) =>
  error instanceof HttpError &&
  ([401, 403].includes(error.status) ||
    (error.status === 400 && error.body.includes("invalid_grant")));

const recordListens = async () => {
  while (true) {
    try {
      const nbUsers = await getUserCount();
      logger.info(`[DbLoop] starting for ${nbUsers} users`);
      for (let i = 0; i < nbUsers; i += 1) {
        const users = await getUser(i);
        for (const us of users) {
          try {
            await loop(us);
            await rearmAccessRefused(us);
          } catch (error) {
            if (error instanceof QuotaExceededError) {
              logger.warn(`[${us.username}]: ${error.message}`);
              continue;
            }
            logger.error(`[${us.username}]: Error during refresh`, error);
            if (isAccessRefused(error)) {
              await notifyAccessRefused(us);
            }
            if (error instanceof HttpError) {
              logger.info("Response of failed request", error.message);
              continue;
            }
            logger.info(
              "There appears to be issues with either your internet connection or Spotify",
            );
          }
        }
      }
      await completeIncompleteArtists();
    } catch (error) {
      logger.error(error);
      // Docker restarts the server, which resumes the imports it interrupted.
      if (isDatabaseUnreachable(error)) {
        logger.error("Exiting because mongo is unreachable");
        process.exit(1);
      }
    }
    await wait(LOOP_INTERVAL_MS);
  }
};

// Its requests count for the recording of the listens, the artists it
// completes included
export const dbLoop = () => requestSource.run("listens", recordListens);
