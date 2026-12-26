import {
  ArtistShares,
  CountedList,
  Genres,
  ReleaseYears,
  YearAlbum,
  YearSong,
} from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  getArtistShares,
  getGenres,
  getReleaseYearList,
  getReleaseYearsPer,
  RELEASE_YEAR_LISTS,
} from "../../database/queries/taste";
import { answer } from "../../tools/answer";
import { isLoggedOrGuest, validate } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";
import { countedList, interval, toNumber } from "../../tools/zod";
import { statsPerTimesplitRoute } from "./statsPerTimesplit";

export const router = Router();

// The genres of the period, the best first, the limit first or all of them,
// and how many there are.
router.get("/taste/genres", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end, limit } = validate(req.query, countedList);

  const result = await getGenres(user, start, end, limit);
  answer<Genres>(res)(result);
});

statsPerTimesplitRoute<ReleaseYears[]>(
  router,
  "/taste/release_years_per",
)(getReleaseYearsPer);

// The listens of each step of the period and its main artists the most
// listened to, the step chosen by the length of the period.
router.get("/taste/artist_shares", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getArtistShares(user, start, end);
  answer<ArtistShares>(res)(result);
});

// A release year, and what its list holds
const releaseYearList = z.object({
  year: z.preprocess(toNumber, z.number().int()),
  type: z.enum(RELEASE_YEAR_LISTS),
});

// The songs that first came out in a year, or the albums released in it, the
// most listened to in the period, the limit first or all of them, and how
// many there are.
router.get(
  "/taste/release_years/:year/:type",
  isLoggedOrGuest,
  async (req, res) => {
    const { user } = req as LoggedRequest;
    const { year, type } = validate(req.params, releaseYearList);
    const { start, end, limit } = validate(req.query, countedList);

    const result = await getReleaseYearList(
      user,
      start,
      end,
      year,
      type,
      limit,
    );
    answer<CountedList<YearSong | YearAlbum>>(res)(result);
  },
);
