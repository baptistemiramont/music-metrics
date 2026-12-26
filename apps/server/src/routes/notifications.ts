import { LANGUAGES, NotificationKey } from "@music-metrics/contract";
import { Router } from "express";
import { z } from "zod";

import { forgetDevice, saveDevice } from "../database/queries/notifications";
import { getVapidKeys } from "../database/queries/privateData";
import { answer } from "../tools/answer";
import { logged, validate } from "../tools/middleware";
import { isPushEndpoint } from "../tools/notifications/push";
import { LoggedRequest } from "../tools/types";

export const router = Router();

// The key a browser needs to turn the notifications on
router.get("/key", logged, async (_, res) => {
  const { publicKey } = await getVapidKeys();
  answer<NotificationKey>(res)({ publicKey });
});

const endpointSchema = z.string().max(2048);

// A key of these bytes in base64url, as the browser gives it: any other would
// fail each notification
const keyOf = (bytes: number) =>
  z
    .string()
    .regex(/^[\w-]+$/)
    .refine((key) => Buffer.from(key, "base64url").length === bytes);

const deviceSchema = z.object({
  endpoint: endpointSchema.refine(isPushEndpoint),
  keys: z.object({ p256dh: keyOf(65), auth: keyOf(16) }),
  language: z.enum(LANGUAGES),
});

router.post("/devices", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { endpoint, keys, language } = validate(req.body, deviceSchema);

  await saveDevice({ owner: user._id, endpoint, keys, language });
  res.status(204).end();
});

router.post("/devices/forget", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { endpoint } = validate(
    req.body,
    z.object({ endpoint: endpointSchema }),
  );

  await forgetDevice(user._id, endpoint);
  res.status(204).end();
});
