import { RecapAnswer } from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import {
  generateRecap,
  getRecap,
  openRecapYearsOf,
  recapYearUnderWay,
} from "../../database/queries/recap";
import { answer } from "../../tools/answer";
import { isLoggedOrGuest, logged, validate } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";
import { toNumber } from "../../tools/zod";

export const router = Router();

const recapYear = z.preprocess(toNumber, z.number().int());

// A recap, the latest one open when no recap year is given, beside the recap
// years whose recap can be read.
router.get("/recap", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { year } = validate(
    req.query,
    z.object({ year: recapYear.optional() }),
  );

  const now = new Date();
  const years = openRecapYearsOf(user, now);
  const shown = year ?? years[0];
  if (shown === undefined) {
    answer<RecapAnswer>(res)({
      years,
      underWay: recapYearUnderWay(user, now),
      recap: null,
    });
    return;
  }
  const recap = await getRecap(user, shown, now);
  answer<RecapAnswer>(res)({ years, ...recap });
});

// Counts a recap again, with the listens imported since.
router.post("/recap/:year/generate", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { year } = validate(req.params, z.object({ year: recapYear }));

  const now = new Date();
  const recap = await generateRecap(user, year, now);
  answer<RecapAnswer>(res)({ years: openRecapYearsOf(user, now), ...recap });
});
