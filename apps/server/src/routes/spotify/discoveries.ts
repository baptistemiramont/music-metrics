import {
  CountedList,
  DiveOfPeriod,
  ExplorationStep,
  HookedSong,
  LastingDiscoveries,
  LateDiscovery,
  NewArtist,
  NewSongs,
  Release,
  Returns,
} from "@music-metrics/contract";
import { Router } from "express";

import {
  getExploration,
  getLastingDiscoveries,
  getLateDiscoveries,
  getNewArtists,
  getNewSongs,
  getReleases,
  getReturns,
} from "../../database/queries/discoveries";
import { getDeepDives, getHookedSongs } from "../../database/queries/habits";
import { answer } from "../../tools/answer";
import { isLoggedOrGuest, validate } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";
import { countedList } from "../../tools/zod";
import { statsPerTimesplitRoute } from "./statsPerTimesplit";

export const router = Router();

// The songs first heard in the period.
router.get("/discoveries/songs", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getNewSongs(user, start, end, limit);
  answer<NewSongs>(res)(result);
});

// The artists first credited in the period.
router.get("/discoveries/artists", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getNewArtists(user, start, end, limit);
  answer<CountedList<NewArtist>>(res)(result);
});

// The artists played again in the period after a long break.
router.get("/discoveries/returns", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getReturns(user, start, end, limit);
  answer<Returns>(res)(result);
});

// The songs hooked in the period, each once.
router.get("/discoveries/hooked", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getHookedSongs(user, start, end, new Date(), limit);
  answer<CountedList<HookedSong>>(res)(result);
});

// The artists dove into in the period, each once.
router.get("/discoveries/dives", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getDeepDives(user, start, end, new Date(), limit);
  answer<CountedList<DiveOfPeriod>>(res)(result);
});

// The releases out in the period and listened in it.
router.get("/discoveries/releases", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getReleases(user, start, end, limit);
  answer<CountedList<Release>>(res)(result);
});

// The songs first heard in the period, out years before.
router.get("/discoveries/late", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getLateDiscoveries(user, start, end, limit);
  answer<CountedList<LateDiscovery>>(res)(result);
});

// The listening of each step of the period, and that of the songs first heard
// in it.
statsPerTimesplitRoute<ExplorationStep[]>(
  router,
  "/discoveries/exploration",
)(getExploration);

// The artists first credited in the period that lasted or faded.
router.get("/discoveries/lasting", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getLastingDiscoveries(
    user,
    start,
    end,
    new Date(),
    limit,
  );
  answer<LastingDiscoveries>(res)(result);
});
