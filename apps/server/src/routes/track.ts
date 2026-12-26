import {
  NeverListened,
  RankResponse,
  SongTimelineResponse,
  Track,
  TrackInfoWithFullArtistAlbum,
  TrackStatsResponse,
} from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  getArtists,
  getPrimaryIds,
  getTracks,
  getTrackListenedCount,
  getTrackFirstAndLastListened,
  bestPeriodOfTrack,
  getTrackRecentHistory,
  getListenedAlbumsOfTrack,
  getRankOf,
  getSongListens,
  getSongTimeline,
  ItemType,
} from "../database";
import { getAlbums } from "../database/queries/album";
import { answer } from "../tools/answer";
import { NotFoundError } from "../tools/errors/error";
import { isLoggedOrGuest, validate } from "../tools/middleware";
import { LoggedRequest } from "../tools/types";
import { itemListensSchema } from "../tools/zod";

export const router = Router();

const getTracksSchema = z.object({ ids: z.string() });

router.get("/:ids", isLoggedOrGuest, async (req, res) => {
  const { ids } = validate(req.params, getTracksSchema);
  const tracks = await getTracks(ids.split(","));
  if (!tracks || tracks.length === 0) {
    throw new NotFoundError();
  }
  answer<Track[]>(res)(tracks);
});

const getTrackStats = z.object({ id: z.string() });

// A merged version shows its song, under the primary version
const resolvePrimaryId = async (id: string) =>
  (await getPrimaryIds([id])).get(id) ?? id;

router.get("/:id/stats", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const id = await resolvePrimaryId(validate(req.params, getTrackStats).id);
  const [track] = await getTracks([id]);
  const [trackArtist] = track?.artists ?? [];
  if (!track || !trackArtist) {
    throw new NotFoundError();
  }
  const [
    [album],
    count,
    [artist],
    firstLast,
    bestPeriod,
    recentHistory,
    listenedAlbums,
  ] = await Promise.all([
    getAlbums([track.album]),
    getTrackListenedCount(user, id),
    getArtists([trackArtist]),
    getTrackFirstAndLastListened(user, track.id),
    bestPeriodOfTrack(user, track.id),
    getTrackRecentHistory(user, track),
    getListenedAlbumsOfTrack(user, track),
  ]);
  if (!count || !firstLast) {
    answer<NeverListened>(res)({ code: "NEVER_LISTENED" });
    return;
  }
  if (!artist || !album) {
    throw new NotFoundError();
  }
  answer<TrackStatsResponse>(res)({
    track,
    artist,
    album,
    bestPeriod,
    firstLast,
    recentHistory,
    listenedAlbums,
    total: { count },
  });
});

router.get("/:id/rank", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const id = await resolvePrimaryId(validate(req.params, getTrackStats).id);

  const [track] = await getTracks([id]);
  if (!track) {
    throw new NotFoundError();
  }
  const rank = await getRankOf(ItemType.track, user, id);
  answer<RankResponse>(res)(rank);
});

router.get("/:id/timeline", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const id = await resolvePrimaryId(validate(req.params, getTrackStats).id);

  const timeline = await getSongTimeline(user, id, new Date());
  if (!timeline) {
    answer<NeverListened>(res)({ code: "NEVER_LISTENED" });
    return;
  }
  answer<SongTimelineResponse>(res)(timeline);
});

router.get("/:id/listens", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const id = await resolvePrimaryId(validate(req.params, getTrackStats).id);
  const page = validate(req.query, itemListensSchema);

  const listens = await getSongListens(user, id, page);
  answer<TrackInfoWithFullArtistAlbum[]>(res)(listens);
});
