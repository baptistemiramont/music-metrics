import {
  CountedList,
  SPOKEN_KINDS,
  SpokenPlay,
  SpokenSummary,
  SpokenTitle,
} from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  getSpokenPlays,
  getSpokenSummary,
  getSpokenTitles,
} from "../../database/queries/spoken";
import { answer } from "../../tools/answer";
import { isLoggedOrGuest, validate } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";
import { countedList, interval } from "../../tools/zod";

export const router = Router();

// The podcasts or the audiobooks
const spokenKind = z.object({ kind: z.enum(SPOKEN_KINDS) });

// The time and the count of those of the period, and when the last play of
// the whole history ended.
router.get("/spoken/:kind", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { kind } = validate(req.params, spokenKind);
  const { start, end } = validate(req.query, interval);

  const result = await getSpokenSummary(user, kind, start, end);
  answer<SpokenSummary>(res)(result);
});

// Those of the period, the longest played first, the limit first or all of
// them, and how many there are.
router.get("/spoken/:kind/titles", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { kind } = validate(req.params, spokenKind);
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getSpokenTitles(user, kind, start, end, limit);
  answer<CountedList<SpokenTitle>>(res)(result);
});

// Their plays in the period, the latest first, the limit first or all of
// them, and how many there are.
router.get("/spoken/:kind/plays", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { kind } = validate(req.params, spokenKind);
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getSpokenPlays(user, kind, start, end, limit);
  answer<CountedList<SpokenPlay>>(res)(result);
});
