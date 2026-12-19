import { Router } from "express";
import { z } from "zod";

import {
  getArtists,
  getFirstAndLastListened,
  getMostListenedSongOfArtist,
  getTotalListeningOfArtist,
  searchArtist,
  blacklistArtist,
  unblacklistArtist,
  getMostListenedAlbumOfArtist,
  getRankOf,
  ItemType,
  getArtistListens,
  getArtistTimeline,
} from "../database";
import { getArtistsLinkedTo } from "../database/queries/localFiles";
import { MalformedError, NotFoundError } from "../tools/errors/error";
import {
  linkLocalArtist,
  unlinkLocalArtist,
} from "../tools/importers/localPlays";
import { isLocalId, UNIDENTIFIED_LOCAL_ID } from "../tools/localFiles";
import { isLoggedOrGuest, logged, validate } from "../tools/middleware";
import { LoggedRequest } from "../tools/types";
import { itemListensSchema } from "../tools/zod";

export const router = Router();

const getArtistsSchema = z.object({ ids: z.string() });

router.get("/:ids", isLoggedOrGuest, async (req, res) => {
  const { ids } = validate(req.params, getArtistsSchema);
  const artists = await getArtists(ids.split(","));
  if (!artists || artists.length === 0) {
    throw new NotFoundError();
  }
  res.status(200).send(artists);
});

const getArtistStats = z.object({ id: z.string() });

router.get("/:id/stats", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);

  const [artist] = await getArtists([id]);
  if (!artist) {
    throw new NotFoundError();
  }
  const promises = [
    getFirstAndLastListened(user, id),
    getMostListenedSongOfArtist(user, id, 10),
    getMostListenedAlbumOfArtist(user, id),
    getTotalListeningOfArtist(user, id),
  ];
  const [firstLast, mostListened, albumMostListened, total] =
    await Promise.all(promises);
  if (!total) {
    res.status(200).send({ code: "NEVER_LISTENED" });
    return;
  }
  res
    .status(200)
    .send({ artist, firstLast, mostListened, albumMostListened, total });
});

router.get("/:id/rank", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);

  const [artist] = await getArtists([id]);
  if (!artist) {
    throw new NotFoundError();
  }
  const rank = await getRankOf(ItemType.artist, user, id);
  res.status(200).send(rank);
});

router.get("/:id/timeline", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);

  const timeline = await getArtistTimeline(user, id, new Date());
  if (!timeline) {
    res.status(200).send({ code: "NEVER_LISTENED" });
    return;
  }
  res.status(200).send(timeline);
});

router.get("/:id/listens", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);
  const page = validate(req.query, itemListensSchema);

  const listens = await getArtistListens(user, id, page);
  res.status(200).send(listens);
});

const search = z.object({ query: z.string().min(3).max(64) });

router.get("/search/:query", isLoggedOrGuest, async (req, res) => {
  const { query } = validate(req.params, search);

  const results = await searchArtist(query);
  res.status(200).send(results);
});

const blacklist = z.object({ id: z.string() });

router.post("/blacklist/:id", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, blacklist);

  await blacklistArtist(user._id.toString(), id);
  res.status(204).end();
});

router.post("/unblacklist/:id", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, blacklist);

  await unblacklistArtist(user._id.toString(), id);
  res.status(204).end();
});

// A local artist can be linked to a Spotify artist, but the unidentified one,
// which holds several, cannot.
const isLinkable = (id: string) =>
  isLocalId(id) && id !== UNIDENTIFIED_LOCAL_ID;

const link = z.object({ id: z.string(), artistId: z.string() });

router.post("/link/:id/:artistId", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id, artistId } = validate(req.params, link);

  const [[localArtist], [artist]] = await Promise.all([
    getArtists([id]),
    getArtists([artistId]),
  ]);
  if (!localArtist || !artist) {
    throw new NotFoundError();
  }
  if (!isLinkable(localArtist.id) || isLocalId(artist.id)) {
    throw new MalformedError();
  }
  await linkLocalArtist(user, localArtist, artist.id);
  res.status(204).end();
});

router.post("/unlink/:id", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);

  const [localArtist] = await getArtists([id]);
  if (!localArtist) {
    throw new NotFoundError();
  }
  if (!isLinkable(localArtist.id)) {
    throw new MalformedError();
  }
  await unlinkLocalArtist(user, localArtist);
  res.status(204).end();
});

router.get("/:id/linked", isLoggedOrGuest, async (req, res) => {
  const { id } = validate(req.params, getArtistStats);

  res.status(200).send(await getArtistsLinkedTo(id));
});
