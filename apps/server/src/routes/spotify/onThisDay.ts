import { Router } from "express";

import { getOnThisDay } from "../../database/queries/onThisDay";
import { isLoggedOrGuest } from "../../tools/middleware";
import { LoggedRequest } from "../../tools/types";

export const router = Router();

// Today's date in the earlier years of the account.
router.get("/on-this-day", isLoggedOrGuest, async (req, res) => {
  const { user } = req as LoggedRequest;

  const result = await getOnThisDay(user, new Date());
  res.status(200).send(result);
});
