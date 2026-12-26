import { GlobalPreferences, SpotifyRequests } from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import { getGlobalPreferences, updateGlobalPreferences } from "../database";
import { getSpotifyRequests } from "../database/queries/spotifyRequests";
import { answer } from "../tools/answer";
import { MIN_REQUEST_BUDGET } from "../tools/apis/budget";
import { NotFoundError } from "../tools/errors/error";
import { admin, logged, validate } from "../tools/middleware";

export const router = Router();

router.get("/preferences", async (req, res) => {
  const preferences = await getGlobalPreferences();
  if (!preferences) {
    throw new NotFoundError();
  }
  answer<GlobalPreferences>(res)(preferences);
});

const updateGlobalPreferencesSchema = z.object({
  allowRegistrations: z.boolean().optional(),
  allowAffinity: z.boolean().optional(),
  requestBudget: z.number().int().min(MIN_REQUEST_BUDGET).optional(),
});

router.post("/preferences", logged, admin, async (req, res) => {
  const modifications = validate(req.body, updateGlobalPreferencesSchema);

  const newPrefs = await updateGlobalPreferences(modifications);
  if (!newPrefs) {
    throw new NotFoundError();
  }
  answer<GlobalPreferences>(res)(newPrefs);
});

// The requests the instance sent Spotify, the limits they met and the budget
router.get("/spotify-requests", logged, admin, async (_, res) => {
  answer<SpotifyRequests>(res)(await getSpotifyRequests());
});
