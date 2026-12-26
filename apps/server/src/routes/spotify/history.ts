import {
  ListenCount,
  ListeningSession,
  TrackInfoWithFullArtistAlbum,
} from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  countRemovedListens,
  getLongestListeningSession,
  getRemovedListens,
  getSongs,
  removeListens,
  restoreListens,
} from "../../database";
import { answer } from "../../tools/answer";
import { isLoggedOrGuest, logged, validate } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";
import { interval, listOrder, toDate, toNumber } from "../../tools/zod";

export const router = Router();

const gethistorySchema = z
  .object({
    number: z.preprocess(toNumber, z.number().max(20)),
    offset: z.preprocess(toNumber, z.number()),
    start: z.preprocess(toDate, z.date().optional()),
    end: z.preprocess(toDate, z.date().optional()),
  })
  .extend(listOrder(["date", "duration"] as const, "desc").shape);

router.get("/gethistory", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { number, offset, start, end, sort, order, search, genre } = validate(
    req.query,
    gethistorySchema,
  );

  const tracks = await getSongs(
    user._id.toString(),
    offset,
    number,
    start && end ? { start, end } : undefined,
    { sort, order, search, genre },
  );
  answer<TrackInfoWithFullArtistAlbum[]>(res)(tracks);
});

const pageSchema = gethistorySchema.pick({ number: true, offset: true });

// The listens the account removed, the latest first, a page at a time.
router.get("/removed-listens", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { number, offset } = validate(req.query, pageSchema);

  const listens = await getRemovedListens(user._id.toString(), offset, number);
  answer<TrackInfoWithFullArtistAlbum[]>(res)(listens);
});

router.get("/removed-listens/count", logged, async (req, res) => {
  const { user } = req as LoggedRequest;

  const count = await countRemovedListens(user._id.toString());
  answer<ListenCount>(res)({ count });
});

// The listens of the account to remove or to restore, the ones of other
// accounts left alone.
const listenIdsSchema = z.object({
  ids: z
    .array(z.string().regex(/^[0-9a-f]{24}$/))
    .min(1)
    .max(1000),
});

router.post("/listens/remove", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { ids } = validate(req.body, listenIdsSchema);

  await removeListens(user._id.toString(), ids);
  res.status(204).end();
});

router.post("/listens/restore", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { ids } = validate(req.body, listenIdsSchema);

  await restoreListens(user._id.toString(), ids);
  res.status(204).end();
});

router.post("/listens/restore-all", logged, async (req, res) => {
  const { user } = req as LoggedRequest;

  await restoreListens(user._id.toString());
  res.status(204).end();
});

router.get("/top/sessions", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getLongestListeningSession(
    user._id.toString(),
    start,
    end,
  );
  answer<ListeningSession[]>(res)(result);
});
