import {
  Artist,
  ArtistAlbum,
  ArtistSong,
  ArtistStatsResponse,
  ArtistTimelineResponse,
  CountedList,
  NeverListened,
  RankResponse,
  TrackInfoWithFullArtistAlbum,
} from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  getArtists,
  getFirstAndLastListened,
  getArtistSongs,
  getTotalListeningOfArtist,
  searchArtist,
  blacklistArtist,
  unblacklistArtist,
  getArtistAlbums,
  getRankOf,
  ItemType,
  getArtistListens,
  getArtistTimeline,
} from "../database";
import { getArtistsLinkedTo } from "../database/queries/localFiles";
import { answer } from "../tools/answer";
import { MalformedError, NotFoundError } from "../tools/errors/error";
import {
  linkLocalArtist,
  unlinkLocalArtist,
} from "../tools/importers/localPlays";
import { isLocalId, UNIDENTIFIED_LOCAL_ID } from "../tools/localFiles";
import { isLoggedOrGuest, logged, validate } from "../tools/middleware";
import { LoggedRequest } from "../tools/types";
import { itemListensSchema, listLimit } from "../tools/zod";

export const router = Router();

const getArtistsSchema = z.object({ ids: z.string() });

router.get("/:ids", isLoggedOrGuest, async (req, res) => {
  const { ids } = validate(req.params, getArtistsSchema);
  const artists = await getArtists(ids.split(","));
  if (!artists || artists.length === 0) {
    throw new NotFoundError();
  }
  answer<Artist[]>(res)(artists);
});

const getArtistStats = z.object({ id: z.string() });

router.get("/:id/stats", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);

  const [artist] = await getArtists([id]);
  if (!artist) {
    throw new NotFoundError();
  }
  const [firstLast, total] = await Promise.all([
    getFirstAndLastListened(user, id),
    getTotalListeningOfArtist(user, id),
  ]);
  if (!total) {
    answer<NeverListened>(res)({ code: "NEVER_LISTENED" });
    return;
  }
  answer<ArtistStatsResponse>(res)({ artist, firstLast, total });
});

router.get("/:id/rank", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);

  const [artist] = await getArtists([id]);
  if (!artist) {
    throw new NotFoundError();
  }
  const rank = await getRankOf(ItemType.artist, user, id);
  answer<RankResponse>(res)(rank);
});

router.get("/:id/timeline", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);

  const timeline = await getArtistTimeline(user, id, new Date());
  if (!timeline) {
    answer<NeverListened>(res)({ code: "NEVER_LISTENED" });
    return;
  }
  answer<ArtistTimelineResponse>(res)(timeline);
});

router.get("/:id/listens", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);
  const page = validate(req.query, itemListensSchema);

  const listens = await getArtistListens(user, id, page);
  answer<TrackInfoWithFullArtistAlbum[]>(res)(listens);
});

const listOfArtist = z.object(listLimit);

// The songs of the artist, as main or featured artist, the most listened
// first, the limit first or all of them, and how many there are
router.get("/:id/songs", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);
  const { limit } = validate(req.query, listOfArtist);

  const songs = await getArtistSongs(user, id, limit);
  answer<CountedList<ArtistSong>>(res)(songs);
});

// The albums the songs of the artist were played from, the same way
router.get("/:id/albums", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { id } = validate(req.params, getArtistStats);
  const { limit } = validate(req.query, listOfArtist);

  const albums = await getArtistAlbums(user, id, limit);
  answer<CountedList<ArtistAlbum>>(res)(albums);
});

const search = z.object({ query: z.string().min(3).max(64) });

router.get("/search/:query", isLoggedOrGuest, async (req, res) => {
  const { query } = validate(req.params, search);

  const results = await searchArtist(query);
  answer<Artist[]>(res)(results);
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

  answer<Artist[]>(res)(await getArtistsLinkedTo(id));
});
