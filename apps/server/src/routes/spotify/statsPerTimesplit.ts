import { Router } from "express";

import { isLoggedOrGuest, validate } from "../../tools/middleware";
import { LoggedRequest, Timesplit } from "../../tools/types";
import { intervalPerSchema } from "../../tools/zod";

// A route for the statistics of a period split by hour, day, week, month or
// year, or not split at all.
export function statsPerTimesplitRoute(
  router: Router,
  path: string,
  getStats: (
    user: LoggedRequest["user"],
    start: Date,
    end: Date,
    timeSplit: Timesplit,
  ) => Promise<unknown>,
) {
  router.get(path, isLoggedOrGuest, async (req, res) => {
    const { user } = req as LoggedRequest;
    const { start, end, timeSplit } = validate(req.query, intervalPerSchema);

    const result = await getStats(user, start, end, timeSplit);
    res.status(200).send(result);
  });
}
