import { Timesplit } from "@music-metrics/contract";
import { Router } from "express";

import { answer, Checked, Sendable } from "../../tools/answer";
import { isLoggedOrGuest, validate } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";
import { intervalPerSchema } from "../../tools/zod";

// A route for the statistics of a period split by hour, day, week, month or
// year, or not split at all. In two calls, as answer.
export const statsPerTimesplitRoute =
  <Answer = never>(router: Router, path: string) =>
  <Stats extends Sendable<Answer>>(
    getStats: (
      user: LoggedRequest["user"],
      start: Date,
      end: Date,
      timeSplit: Timesplit,
    ) => PromiseLike<Checked<Stats, Answer>>,
  ) => {
    router.get(path, isLoggedOrGuest, async (req, res) => {
      const { user } = req as LoggedRequest;
      const { start, end, timeSplit } = validate(req.query, intervalPerSchema);

      const result = await getStats(user, start, end, timeSplit);
      answer<Answer>(res)<Stats>(result);
    });
  };
