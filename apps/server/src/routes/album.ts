import {
  Album,
  AlbumStatsResponse,
  NeverListened,
  RankResponse,
  Timeline,
  TrackInfoWithFullArtistAlbum,
} from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import { getArtists, getRankOf, ItemType } from "../database";
import {
  getAlbumListens,
  getAlbumSongs,
  getAlbums,
  getAlbumTimeline,
  getFirstAndLastListenedAlbum,
} from "../database/queries/album";
import { answer } from "../tools/answer";
import { NotFoundError } from "../tools/errors/error";
import { isLoggedOrGuest, validate, withHttpClient } from "../tools/middleware";
import { wait } from "../tools/retry";
import { itemListensSchema } from "../tools/zod";
import { keepTracklist } from "../tools/tracklist";
import { LoggedRequest, SpotifyRequest } from "../tools/types";

export const router = Router();

// How long the first view of an album waits for Spotify to list its
// tracklist: past it, the view shows the songs played from the album, and the
// next one the tracklist.
const TRACKLIST_WAIT_MS = 3000;

const getAlbumsSchema = z.object({ ids: z.string() });

router.get("/:ids", isLoggedOrGuest, async (req, res) => {
  const { ids } = validate(req.params, getAlbumsSchema);
  const albums = await getAlbums(ids.split(","));
  if (!albums || albums.length === 0) {
    throw new NotFoundError();
  }
  answer<Album[]>(res)(albums);
});

const getAlbumStats = z.object({ id: z.string() });

router.get("/:id/stats", isLoggedOrGuest, withHttpClient, async (req, res) => {
  const { user, client } = req as LoggedRequest & SpotifyRequest;
  const { id } = validate(req.params, getAlbumStats);
  const [album] = await getAlbums([id]);
  if (!album) {
    throw new NotFoundError();
  }
  await Promise.race([keepTracklist(client, id), wait(TRACKLIST_WAIT_MS)]);
  const [firstLast, tracks, artists] = await Promise.all([
    getFirstAndLastListenedAlbum(user, id),
    getAlbumSongs(user, id),
    getArtists(album.artists),
  ]);
  answer<AlbumStatsResponse>(res)({ album, artists, firstLast, tracks });
});

router.get("/:id/rank", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getAlbumStats);
  const [album] = await getAlbums([id]);
  if (!album) {
    throw new NotFoundError();
  }
  const rank = await getRankOf(ItemType.album, user, id);
  answer<RankResponse>(res)(rank);
});

router.get("/:id/timeline", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getAlbumStats);

  const timeline = await getAlbumTimeline(user, id, new Date());
  if (!timeline) {
    answer<NeverListened>(res)({ code: "NEVER_LISTENED" });
    return;
  }
  answer<Timeline>(res)(timeline);
});

router.get("/:id/listens", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getAlbumStats);
  const page = validate(req.query, itemListensSchema);

  const listens = await getAlbumListens(user, id, page);
  answer<TrackInfoWithFullArtistAlbum[]>(res)(listens);
});
