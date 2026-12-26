import { NotificationKind } from "@music-metrics/contract";

import { getAllUsers, getUserFromField } from "../../database";
import {
  dayIn,
  statsTimezone,
  weekStartsOn,
} from "../../database/queries/days";
import {
  devicesOf,
  forgetDevice,
  forgetRefused,
  getOpenedRecapYear,
  getWeekBefore,
  noteNotified,
} from "../../database/queries/notifications";
import { NotifiedDevice } from "../../database/schemas/notifiedDevice";
import { User } from "../../database/schemas/user";
import { logger } from "../logger";
import { wait } from "../retry";
import { push, PushedNotification } from "./push";
import { notificationTexts } from "./texts";

// What the accounts are notified of: their finished week and the opening of
// their recap, from 10 in the morning in the time zone of their statistics,
// and the service alerts as they happen.

type Texts = (typeof notificationTexts)["en"];

const NOTIFICATION_HOUR = 10;
const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const SETTINGS_URL = "/settings/account";

const languageFor = (user: User, device: NotifiedDevice) => {
  const { language } = user.settings;
  return language === "follow" ? device.language : language;
};

// Sends it to every device of the account, unless it muted its kind, and tells
// whether one was reached. A device that cannot be holds back none of the
// others.
async function notify(
  { _id }: User,
  kind: NotificationKind,
  write: (texts: Texts) => PushedNotification,
) {
  // Read again: an import may have run for hours since its account was read
  const user = await getUserFromField("_id", _id, false);
  if (!user || user.settings.mutedNotifications?.includes(kind)) {
    return false;
  }
  const devices = await devicesOf(user._id);
  const reached = await Promise.all(
    devices.map(async (device) => {
      try {
        const texts = notificationTexts[languageFor(user, device)];
        const known = await push(device, write(texts));
        if (!known) {
          await forgetDevice(user._id, device.endpoint);
        }
        return known;
      } catch (error) {
        logger.warn(`[${user.username}]: a device was not notified`, error);
        return false;
      }
    }),
  );
  return reached.includes(true);
}

// The page of the week told: the home on its days
const weekUrl = ({ start, end }: { start: Date; end: Date }) =>
  `/?${new URLSearchParams({
    gtype: "custom",
    gstart: start.toISOString(),
    gend: end.toISOString(),
  })}`;

async function notifyWeek(user: User, today: string) {
  // Noted even when nothing is sent: a device turned on later in the day, or
  // the kind no longer muted, waits for the next week
  if (!(await noteNotified(user, "week", today))) {
    return;
  }
  const week = await getWeekBefore(user, today);
  if (week) {
    await notify(user, "week", (texts) => ({
      ...texts.week(week),
      url: weekUrl(week),
    }));
  }
}

async function notifyRecap(user: User, now: Date) {
  const year = await getOpenedRecapYear(user, now);
  if (year !== null && (await noteNotified(user, "recap", year))) {
    await notify(user, "recap", (texts) => ({
      ...texts.recap(year),
      url: "/recap",
    }));
  }
}

const hourIn = (timezone: string, date: Date) =>
  Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "numeric",
      hourCycle: "h23",
    }).format(date),
  );

async function notifyDue(user: User, now: Date) {
  const timezone = statsTimezone(user);
  if (hourIn(timezone, now) < NOTIFICATION_HOUR) {
    return;
  }
  const today = dayIn(timezone, now);
  if (new Date(`${today}T00:00:00Z`).getUTCDay() === weekStartsOn(user)) {
    await notifyWeek(user, today);
  }
  if (today.endsWith("-12-01")) {
    await notifyRecap(user, now);
  }
}

// Notifies the accounts of what is due now and was not told yet: what a
// stopped server missed is told later the same day, or never.
export async function sendDueNotifications(now: Date) {
  for (const user of await getAllUsers(false)) {
    try {
      await notifyDue(user, now);
    } catch (error) {
      logger.error(`[${user.username}]: could not be notified`, error);
    }
  }
}

// Runs for good, from the start of the server
export async function notificationLoop() {
  while (true) {
    try {
      await sendDueNotifications(new Date());
    } catch (error) {
      logger.error("Could not send the notifications due", error);
    }
    await wait(CHECK_INTERVAL_MS);
  }
}

// The service alerts never fail the work they tell about.
async function withoutFailing(user: User, work: () => Promise<unknown>) {
  try {
    await work();
  } catch (error) {
    logger.error(`[${user.username}]: could not be alerted`, error);
  }
}

// Told once, until the listens are recorded again. As long as it reached no
// device, it is still to tell: the listens go on being lost.
export const notifyAccessRefused = (user: User) =>
  withoutFailing(user, async () => {
    if (await noteNotified(user, "refused", true)) {
      const reached = await notify(user, "service", (texts) => ({
        ...texts.refused,
        url: SETTINGS_URL,
      }));
      if (!reached) {
        await forgetRefused(user);
      }
    }
  });

export const rearmAccessRefused = (user: User) =>
  withoutFailing(user, async () => {
    if (user.notified?.refused) {
      await forgetRefused(user);
    }
  });

export const notifyImportEnded = (user: User, end: "success" | "failure") =>
  withoutFailing(user, () =>
    notify(user, "service", (texts) => ({
      ...(end === "success" ? texts.imported : texts.importFailed),
      url: SETTINGS_URL,
    })),
  );
