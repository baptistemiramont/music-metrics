import { Router } from "express";
import { z } from "zod";

import { getArtists, getRankOf, ItemType } from "../database";
import {
  getAlbumSongs,
  getAlbums,
  getFirstAndLastListenedAlbum,
} from "../database/queries/album";
import { NotFoundError } from "../tools/errors/error";
import { isLoggedOrGuest, validate } from "../tools/middleware";
import { LoggedRequest } from "../tools/types";

export const router = Router();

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

router.get("/:id/stats", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getAlbumStats);
  const [album] = await getAlbums([id]);
  if (!album) {
    throw new NotFoundError();
  }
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
