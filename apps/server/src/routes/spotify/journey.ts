import {
  AlwaysThere,
  CountedList,
  Eras,
  FastArtist,
  ForgottenFavorite,
  JOURNEY_ITEMS,
  JourneyItems,
  QUIET_FOR,
  YearHooks,
} from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  getAlwaysThere,
  getEras,
  getFastestArtists,
  getForgottenFavorites,
  getHooksPerYear,
} from "../../database/queries/journey";
import { answer } from "../../tools/answer";
import { isLoggedOrGuest, validate } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";
import { listLimit } from "../../tools/zod";

export const router = Router();

// A list over the whole history, all its items counted, its limit first or
// all of them without a limit.
const wholeHistoryList = z.object(listLimit);
const journeyItems = z.object({ items: z.enum(JOURNEY_ITEMS) });

// The eras of the artists and of the genres over the whole history.
router.get("/journey/eras", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;

  const result = await getEras(user, new Date());
  answer<Eras>(res)(result);
});

// The songs or the artists once often played, and not for a while.
router.get("/journey/forgotten/:items", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { items } = validate(req.params, journeyItems);
  const { since, limit } = validate(
    req.query,
    wholeHistoryList.extend({ since: z.enum(QUIET_FOR).default("6m") }),
  );

  const result = await getForgottenFavorites(
    user,
    items,
    since,
    new Date(),
    limit,
  );
  answer<CountedList<ForgottenFavorite<JourneyItems>>>(res)(result);
});

// The songs or the artists played in the most different months.
router.get(
  "/journey/always-there/:items",
  isLoggedOrGuest,
  async (req, res) => {
    const { user } = req as LoggedRequest;
    const { items } = validate(req.params, journeyItems);
    const { limit } = validate(req.query, wholeHistoryList);

    const result = await getAlwaysThere(user, items, new Date(), limit);
    answer<CountedList<AlwaysThere<JourneyItems>>>(res)(result);
  },
);

// The artists whose releases were heard the soonest after they came out.
router.get("/journey/fastest", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { limit } = validate(req.query, wholeHistoryList);

  const result = await getFastestArtists(user, new Date(), limit);
  answer<CountedList<FastArtist>>(res)(result);
});

// The strongest hooks of each year.
router.get("/journey/hooks", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;

  const result = await getHooksPerYear(user, new Date());
  answer<YearHooks[]>(res)(result);
});
