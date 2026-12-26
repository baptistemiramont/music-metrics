import { Listened } from "@music-metrics/contract";

import { midnightOf, recapBounds } from "../../tools/recapYear";
import { dayNumber, dayOfNumber } from "../../tools/stretches";
import { InfosModel, NotifiedDeviceModel, UserModel } from "../Models";
import { NotifiedDevice } from "../schemas/notifiedDevice";
import { User } from "../schemas/user";
import { statsTimezone } from "./days";
import { rankedAsTops } from "./ranking";
import { countedPeriod, openRecapYearsOf } from "./recap";
import { artistsShown } from "./shown";
import { basicMatch, rankedCreditedArtists } from "./statsTools";

// The devices the accounts are notified on, and what they are told there.

// Known by its endpoint, a device follows the account last logged in on it.
export const saveDevice = ({ endpoint, ...device }: NotifiedDevice) =>
  NotifiedDeviceModel.updateOne(
    { endpoint },
    { $set: device },
    { upsert: true },
  );

export const forgetDevice = (owner: User["_id"], endpoint: string) =>
  NotifiedDeviceModel.deleteOne({ owner, endpoint });

export const forgetDevicesOf = (userId: string) =>
  NotifiedDeviceModel.deleteMany({ owner: userId });

export const devicesOf = (owner: User["_id"]) =>
  NotifiedDeviceModel.find({ owner }).lean<NotifiedDevice[]>();

type Notified = NonNullable<User["notified"]>;

// Notes that the account is notified of it, and tells whether it was not yet:
// noted before it is sent, a notification is never sent twice, even by a
// server that restarts.
export async function noteNotified<Of extends keyof Notified>(
  user: User,
  of: Of,
  value: NonNullable<Notified[Of]>,
) {
  const { modifiedCount } = await UserModel.updateOne(
    { _id: user._id, [`notified.${of}`]: { $ne: value } },
    { $set: { [`notified.${of}`]: value } },
  );
  return modifiedCount > 0;
}

export const forgetRefused = (user: User) =>
  UserModel.updateOne({ _id: user._id }, { $unset: { "notified.refused": 1 } });

// The seven days before this one, "YYYY-MM-DD", in the time zone of the
// statistics: their listens and the artist listened to the most, null when
// they have no listen.
export async function getWeekBefore(user: User, day: string) {
  const timezone = statsTimezone(user);
  const start = midnightOf(dayOfNumber(dayNumber(day) - 7), timezone);
  const end = midnightOf(day, timezone);
  const listened = {
    listens: { $sum: 1 },
    durationMs: { $sum: "$durationMs" },
  };
  const counted = countedPeriod({ start, end });
  const week = basicMatch(user._id, counted.start, counted.end);
  const [[totals], artists] = await Promise.all([
    InfosModel.aggregate<Listened>([
      ...week,
      { $group: { _id: null, ...listened } },
    ]),
    InfosModel.aggregate<Listened & { _id: string }>([
      ...week,
      ...rankedCreditedArtists(user),
      { $group: { _id: "$artistIds", ...listened } },
    ]),
  ]);
  if (!totals) {
    return null;
  }
  const first = rankedAsTops(user, artists)[0]?._id;
  const artist = first && (await artistsShown([first])).get(first)?.name;
  return {
    start,
    end,
    listens: totals.listens,
    durationMs: totals.durationMs,
    artist: artist || null,
  };
}

// The recap year whose recap opened last, null when it has no listen to tell
export async function getOpenedRecapYear(user: User, now: Date) {
  const [year] = openRecapYearsOf(user, now);
  if (year === undefined) {
    return null;
  }
  const { start, end } = countedPeriod(recapBounds(year, statsTimezone(user)));
  const listens = await InfosModel.aggregate([
    ...basicMatch(user._id, start, end),
    { $limit: 1 },
  ]);
  return listens.length > 0 ? year : null;
}
