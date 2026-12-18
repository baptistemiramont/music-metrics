import { Router } from "express";
import { z } from "zod";

import { getGlobalPreferences, updateGlobalPreferences } from "../database";
import { getSpotifyRequests } from "../database/queries/spotifyRequests";
import { MIN_REQUEST_BUDGET } from "../tools/apis/budget";
import { admin, logged, validate } from "../tools/middleware";

export const router = Router();

router.get("/preferences", async (req, res) => {
  const preferences = await getGlobalPreferences();
  res.status(200).send(preferences);
});

const updateGlobalPreferencesSchema = z.object({
  allowRegistrations: z.boolean().optional(),
  allowAffinity: z.boolean().optional(),
  requestBudget: z.number().int().min(MIN_REQUEST_BUDGET).optional(),
});

router.post("/preferences", logged, admin, async (req, res) => {
  const modifications = validate(req.body, updateGlobalPreferencesSchema);

  const newPrefs = await updateGlobalPreferences(modifications);
  res.status(200).send(newPrefs);
});

// The requests the instance sent Spotify, the limits they met and the budget
router.get("/spotify-requests", logged, admin, async (_, res) => {
  res.status(200).send(await getSpotifyRequests());
});
