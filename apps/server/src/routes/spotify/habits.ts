import {
  CountedList,
  CurrentStreak,
  HooksOfPeriod,
  ListeningDays,
  PartArtist,
  PartOfDayListening,
  PartSong,
  TypicalWeek,
  VarietyStep,
} from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  getCurrentStreak,
  getHooksOfPeriod,
  getListeningDays,
  getPartOfDay,
  getPartsOfDay,
  getTypicalWeek,
  getVariety,
  PART_LISTS,
} from "../../database/queries/habits";
import { answer } from "../../tools/answer";
import { isLoggedOrGuest, validate } from "../../tools/middleware";
import { PARTS_OF_DAY } from "../../tools/partsOfDay";
import { LoggedRequest } from "../../tools/types";
import { countedList, interval } from "../../tools/zod";
import { statsPerTimesplitRoute } from "./statsPerTimesplit";

export const router = Router();

// The listens of each day of the period, its busiest day and its streaks.
router.get("/habits/days", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getListeningDays(user, start, end, new Date());
  answer<ListeningDays>(res)(result);
});

// The current streak, whatever the period.
router.get("/habits/streak", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;

  const result = await getCurrentStreak(user, new Date());
  answer<CurrentStreak>(res)(result);
});

// The listens of each hour of each weekday of the period, against the usual
// week.
router.get("/habits/week", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getTypicalWeek(user, start, end, new Date());
  answer<TypicalWeek>(res)(result);
});

// The songs and the artists of each part of the day the most listened to.
router.get("/habits/parts_of_day", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getPartsOfDay(user, start, end);
  answer<PartOfDayListening[]>(res)(result);
});

// A part of the day, and what its list holds
const partList = z.object({
  part: z.enum(PARTS_OF_DAY.map(({ part }) => part)),
  type: z.enum(Object.keys(PART_LISTS) as (keyof typeof PART_LISTS)[]),
});

// The songs or the artists of a part of the day the most listened to, the
// limit first or all of them, and how many there are.
router.get(
  "/habits/parts_of_day/:part/:type",
  isLoggedOrGuest,
  async (req, res) => {
    const { user } = req as LoggedRequest;
    const { part, type } = validate(req.params, partList);
    const { start, end, limit } = validate(req.query, countedList);

    const result = await getPartOfDay(user, start, end, part, type, limit);
    answer<CountedList<PartSong | PartArtist>>(res)(result);
  },
);

// The listens of each step of the period, and the different songs and artists
// they went to.
statsPerTimesplitRoute<VarietyStep[]>(router, "/habits/variety")(getVariety);

// The songs that hooked or came back in the period, the strongest first.
router.get("/habits/hooks", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { start, end } = validate(req.query, interval);

  const result = await getHooksOfPeriod(user, start, end, new Date());
  answer<HooksOfPeriod>(res)(result);
});
