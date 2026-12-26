import { Timesplit } from "@music-metrics/contract";
import { z } from "zod";

export function toBoolean(str: unknown) {
  if (typeof str === "boolean") {
    return str;
  }
  return str != null ? (str as string).toLowerCase() === "true" : undefined;
}

export function toNumber(str: unknown) {
  if (typeof str === "number") {
    return str;
  }
  return str ? parseFloat(str as string) : undefined;
}

export function toDate(str: unknown) {
  return str ? new Date(str as string) : undefined;
}

// The items of a list shown first, all of them without a limit
export const listLimit = {
  limit: z.preprocess(toNumber, z.number().int().min(1).optional()),
};

// A page of the listens of an artist, an album or a song: 20 at most, sorted
// by their date or the time they lasted, of one month only when one is asked,
// "YYYY-MM".
export const itemListensSchema = z.object({
  number: z.preprocess(toNumber, z.number().int().min(1).max(20)),
  offset: z.preprocess(toNumber, z.number().int().min(0)),
  sort: z.enum(["date", "duration"]).default("date"),
  order: z.enum(["asc", "desc"]).default("desc"),
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional(),
});

// The order a list is asked in: the column it is sorted by, which way, the
// text its items are searched for and the genre they are narrowed to.
export const listOrder = <S extends string>(
  sorts: readonly [S, ...S[]],
  order: "asc" | "desc",
) =>
  z.object({
    sort: z.enum(sorts).default(sorts[0]),
    order: z.enum(["asc", "desc"]).default(order),
    search: z.string().trim().max(64).optional(),
    genre: z.string().max(128).optional(),
  });

// The period of a statistic: from start to end, or to now.
export const interval = z.object({
  start: z.preprocess(toDate, z.date()),
  end: z.preprocess(
    toDate,
    z.date().default(() => new Date()),
  ),
});

export const intervalPerSchema = interval.extend({
  timeSplit: z.enum(Timesplit).default(Timesplit.day),
});

// A list over a period, all its items counted, its limit first or all of
// them without a limit.
export const countedList = interval.extend(listLimit);
