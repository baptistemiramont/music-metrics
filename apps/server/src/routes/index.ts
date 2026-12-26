import {
  AdminAccount,
  FIRST_DAYS_OF_WEEK,
  LANGUAGE_SETTINGS,
  Me,
  NOTIFICATION_KINDS,
} from "@music-metrics/contract";
import { randomUUID } from "crypto";

import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";

import {
  changeSetting,
  getAllAdmins,
  getAllUsers,
  getUserFromField,
  setUserAdmin,
  setUserPublicToken,
  storeInUser,
} from "../database";
import { answer } from "../tools/answer";
import { MusicMetricsError, NotFoundError } from "../tools/errors/error";
import {
  admin,
  isLoggedOrGuest,
  logged,
  optionalLoggedOrGuest,
  validate,
} from "../tools/middleware";
import { LoggedRequest, OptionalLoggedRequest } from "../tools/types";
import { deleteUser } from "../tools/user";
import { toBoolean, toNumber } from "../tools/zod";

export const router = Router();

router.get("/", (_, res) => {
  res.status(200).send("Hello !");
});

router.post("/logout", async (_, res) => {
  res.clearCookie("token");
  res.status(200).end();
});

const settingsSchema = z.object({
  historyLine: z.string().transform(toBoolean).optional(),
  preferredStatsPeriod: z.enum(["day", "week", "month", "year"]).optional(),
  nbElements: z.preprocess(
    toNumber,
    z.number().min(5).max(50).default(10).optional(),
  ),
  metricUsed: z.enum(["number", "duration"]).optional(),
  darkMode: z.enum(["follow", "dark", "light"]).optional(),
  language: z.enum(LANGUAGE_SETTINGS).optional(),
  timezone: z
    .string()
    .nullable()
    .transform((e) => e ?? undefined)
    .optional(),
  dateFormat: z
    .string()
    .nullable()
    .transform((e) => e ?? undefined)
    .optional(),
  firstDayOfWeek: z.enum(FIRST_DAYS_OF_WEEK).optional(),
  mutedNotifications: z.array(z.enum(NOTIFICATION_KINDS)).optional(),
});

router.post("/settings", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const payload = validate(req.body, settingsSchema);

  await changeSetting("_id", user._id, payload);
  res.status(200).end();
});

router.get("/me", optionalLoggedOrGuest, async (req, res) => {
  const { user } = req as OptionalLoggedRequest;
  if (user) {
    answer<Me>(res)({ status: true, user });
    return;
  }
  answer<Me>(res)({ status: false });
});

router.post("/generate-public-token", logged, async (req, res) => {
  const { user } = req as LoggedRequest;

  const token = randomUUID();
  await setUserPublicToken(user._id.toString(), token);
  answer<string>(res)(token);
});

router.post("/delete-public-token", logged, async (req, res) => {
  const { user } = req as LoggedRequest;

  await setUserPublicToken(user._id.toString(), null);
  res.status(200).end();
});

router.get("/accounts", isLoggedOrGuest, async (_, res) => {
  const users = await getAllUsers(false);
  answer<AdminAccount[]>(res)(
    users.map((user) => ({
      id: user._id.toString(),
      username: user.username,
      admin: user.admin,
      firstListenedAt: user.firstListenedAt,
    })),
  );
});

const setAdmin = z.object({ id: z.string() });

const setAdminBody = z.object({ status: z.preprocess(toBoolean, z.boolean()) });

class LastAdminError extends MusicMetricsError {
  type = "MALFORMED" as const;
  code = "CANNOT_HAVE_ZERO_ADMIN";
}

router.put("/admin/:id", logged, admin, async (req, res) => {
  const { id } = validate(req.params, setAdmin);
  const { status } = validate(req.body, setAdminBody);

  const users = await getAllAdmins();
  if (users.length <= 1 && status === false) {
    throw new LastAdminError();
  }
  await setUserAdmin(id, status);
  res.status(204).end();
});

const deleteAccount = z.object({ id: z.string() });

router.delete("/account/:id", logged, admin, async (req, res) => {
  const { id } = validate(req.params, deleteAccount);

  const user = await getUserFromField("_id", new Types.ObjectId(id), false);
  if (!user) {
    throw new NotFoundError();
  }
  // Refused while the account imports.
  await deleteUser(id);
  res.status(204).end();
});

const rename = z.object({ newName: z.string().max(64).min(2) });

router.put("/rename", logged, async (req, res) => {
  const { user } = req as LoggedRequest;
  const { newName } = validate(req.body, rename);

  await storeInUser("_id", user._id, { username: newName });
  res.status(204).end();
});
