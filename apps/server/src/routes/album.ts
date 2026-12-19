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
  res.status(200).send(albums);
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
  const promises = [
    getFirstAndLastListenedAlbum(user, id),
    getAlbumSongs(user, id),
    getArtists(album.artists),
  ];
  const [firstLast, tracks, artists] = await Promise.all(promises);
  res.status(200).send({ album, artists, firstLast, tracks });
});

router.get("/:id/rank", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getAlbumStats);
  const [album] = await getAlbums([id]);
  if (!album) {
    throw new NotFoundError();
  }
  const rank = await getRankOf(ItemType.album, user, id);
  res.status(200).send(rank);
});

router.get("/:id/timeline", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getAlbumStats);

  const timeline = await getAlbumTimeline(user, id, new Date());
  if (!timeline) {
    res.status(200).send({ code: "NEVER_LISTENED" });
    return;
  }
  res.status(200).send(timeline);
});

router.get("/:id/listens", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getAlbumStats);
  const page = validate(req.query, itemListensSchema);

  const listens = await getAlbumListens(user, id, page);
  res.status(200).send(listens);
});
